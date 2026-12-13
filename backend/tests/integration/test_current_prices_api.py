import asyncio
from uuid import UUID, uuid4

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy import Select, event, func, select, text, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.accounts.infrastructure.orm import OrganizationMembershipRecord
from app.modules.price_lists.application.current_price_dto import (
    CatalogItem,
    CurrentPriceFilters,
)
from app.modules.price_lists.domain.current_price_search import normalize_current_price_query
from app.modules.price_lists.infrastructure.approval_orm import (
    AuditLogRecord,
    CurrentPriceListVersionRecord,
)
from app.modules.price_lists.infrastructure.current_price_reader import SqlAlchemyCurrentPriceReader
from tests.integration.test_current_price_impact_api import (
    _rows,
    _upload_rows,
    _v1_rows,
    _v2_rows,
    _v3_rows,
)
from tests.integration.test_price_list_imports_api import _create_supplier, _csrf_headers, _register
from tests.integration.test_price_list_versions_api import _create_version

BASE = "/api/v1/current-prices"


async def _approve(client: AsyncClient, sid: str, vid: str, expected: str | None) -> None:
    result = await client.post(
        f"/api/v1/suppliers/{sid}/price-list-versions/{vid}/approve",
        headers=_csrf_headers(client),
        json={"expected_current_version_id": expected, "confirm_approval": True},
    )
    assert result.status_code == 200, result.text


async def _version(
    client: AsyncClient,
    sid: str,
    rows: list[list[object]],
    previous: str | None = None,
) -> str:
    imported = await _upload_rows(client, sid, f"{uuid4()}.xlsx", rows)
    result = await _create_version(client, sid, imported["id"], previous)
    assert result.status_code == 201, result.text
    return str(result.json()["id"])


@pytest.mark.anyio
async def test_current_prices_follow_pointer_not_latest_or_all_approved(
    api_client: AsyncClient,
    api_app: FastAPI,
) -> None:
    await _register(api_client)
    sid = await _create_supplier(api_client, "الف")
    second_sid = await _create_supplier(api_client, "بتا")
    assert (await api_client.get(BASE)).json()["total"] == 0
    v1 = await _version(api_client, sid, _v1_rows())
    assert (await api_client.get(BASE)).json()["total"] == 0
    await _approve(api_client, sid, v1, None)
    other = await _version(
        api_client,
        second_sid,
        _rows(
            [
                ["0001", "سوکت مستقل", "برند دوم", "بسته", 100, 170000, "محدود"],
            ]
        ),
    )
    await _approve(api_client, second_sid, other, None)
    v2 = await _version(api_client, sid, _v2_rows(), v1)
    rejected = await api_client.post(
        f"/api/v1/suppliers/{sid}/price-list-versions/{v2}/reject",
        headers=_csrf_headers(api_client),
        json={"confirm_rejection": True, "reason": "رد آزمایشی"},
    )
    assert rejected.status_code == 200
    v3 = await _version(api_client, sid, _v3_rows(), v2)
    before = await api_client.get(BASE, params={"q": "۰۰۰۱"})  # noqa: RUF001 -- Persian digits
    assert before.status_code == 200, before.text
    assert before.headers["Cache-Control"] == "private, no-store"
    data = before.json()
    assert data["total"] == 2
    assert [row["price_irr"] for row in data["items"]] == [100000, 170000]
    first = data["items"][0]
    assert first["version"]["id"] == v1
    assert first["version"]["approved_at"]
    assert first["source"]["source_row_number"] == 2
    assert first["source"]["sheet_name"]
    assert "raw_row" not in before.text and "object_key" not in before.text
    async with api_app.state.database.session_factory() as session:
        audits = await session.scalar(select(func.count()).select_from(AuditLogRecord))
    await api_client.get(BASE)
    async with api_app.state.database.session_factory() as session:
        assert await session.scalar(select(func.count()).select_from(AuditLogRecord)) == audits
    await _approve(api_client, sid, v3, v1)
    after = (await api_client.get(BASE, params={"q": "٠٠٠١"})).json()  # noqa: RUF001 -- Arabic digits
    assert [row["price_irr"] for row in after["items"]] == [120000, 170000]
    assert after["items"][0]["pack_size"] == 50
    all_items = (await api_client.get(BASE)).json()
    assert {row["product_code_raw"] for row in all_items["items"]} == {"0001", "CAM-001"}

    def unavailable_object_store(**kwargs: object) -> None:
        raise AssertionError("Price search and provenance must not read object storage")

    api_app.state.document_storage.client.get_object = unavailable_object_store
    assert (await api_client.get(BASE)).status_code == 200
    historical = await api_client.get(
        f"/api/v1/suppliers/{sid}/price-list-versions/{v1}/items/{first['item_id']}"
    )
    assert historical.status_code == 200
    assert historical.json()["price_irr"] == 100000
    assert historical.json()["version"]["id"] == v1


@pytest.mark.anyio
async def test_current_prices_filters_literal_search_and_deep_source(
    api_client: AsyncClient,
    api_app: FastAPI,
) -> None:
    await _register(api_client)
    sid = await _create_supplier(api_client)
    items: list[list[object]] = [
        [f"CODE-{i:03}", f"کابل یک ۱۲ مدل {i}", "NET", "عدد", 1, 100000 + i, "موجود"]
        for i in range(60)
    ]
    items.append(["X%_" + chr(92), "علامت ویژه", "LITERAL", None, None, 900000, "ناموجود"])
    version = await _version(
        api_client, sid, [["عنوان فایل"], [], *_rows(items[:1]), [], *items[1:]]
    )
    await _approve(api_client, sid, version, None)
    page = (await api_client.get(BASE, params={"limit": 1, "offset": 59})).json()
    assert page["total"] == 61
    assert page["items"][0]["product_code_raw"] == "CODE-059"
    source = await api_client.get(
        f"/api/v1/suppliers/{sid}/price-list-versions/{version}/items/{page['items'][0]['item_id']}"
    )
    assert source.status_code == 200, source.text
    assert source.json()["source"]["source_row_number"] == 64
    for q in ("كابل يک ١٢", "کابل یک ۱۲", "code-0"):
        response = await api_client.get(BASE, params={"q": q, "limit": 1})
        assert response.status_code == 200, response.text
        assert response.json()["total"] == 60
    for q in ("%", "_", chr(92)):
        assert (await api_client.get(BASE, params={"q": q})).json()["total"] == 1
    filtered = await api_client.get(
        BASE,
        params={
            "supplier_id": sid,
            "brand": "NET",
            "availability": "in_stock",
            "q": "CODE-059",
        },
    )
    assert filtered.json()["total"] == 1
    assert (await api_client.get(BASE, params={"brand": "NET", "availability": "limited"})).json()[
        "total"
    ] == 0
    assert (await api_client.get(BASE, params={"offset": 100})).json()["items"] == []
    sql_counts = []
    statements: list[object] = []

    def record_query(*args: object) -> None:
        statements.append(args)

    engine = api_app.state.database.engine.sync_engine
    event.listen(engine, "before_cursor_execute", record_query)
    try:
        for limit in (1, 50):
            statements.clear()
            assert (await api_client.get(BASE, params={"limit": limit})).status_code == 200
            sql_counts.append(len(statements))
    finally:
        event.remove(engine, "before_cursor_execute", record_query)
    assert sql_counts[0] == sql_counts[1]
    assert max(sql_counts) <= 6
    brands = (await api_client.get(f"{BASE}/brands", params={"limit": 1})).json()
    assert brands["items"] == ["LITERAL"] and brands["total"] == 2
    assert (await api_client.get(f"{BASE}/brands", params={"q": "net"})).json()["items"] == ["NET"]
    assert (await api_client.get(f"{BASE}/brands", params={"offset": 1})).json()["items"] == ["NET"]
    for params in (
        {"limit": 101},
        {"offset": -1},
        {"availability": "bad"},
        {"q": "a" * 121},
        {"supplier_id": "bad"},
        {"organization_id": str(uuid4())},
        {"brand": "x" * 256},
    ):
        invalid = await api_client.get(BASE, params=params)
        assert invalid.status_code == 422, invalid.text
        assert invalid.headers["Cache-Control"] == "private, no-store"


@pytest.mark.anyio
async def test_current_price_tenant_role_and_supplier_lifecycle(
    api_client: AsyncClient,
    api_app: FastAPI,
) -> None:
    unauth = await api_client.get(BASE)
    assert unauth.status_code == 401
    assert unauth.headers["Cache-Control"] == "private, no-store"
    account = await _register(api_client)
    sid = await _create_supplier(api_client)
    version = await _version(api_client, sid, _v1_rows())
    await _approve(api_client, sid, version, None)
    item_id = (await api_client.get(BASE)).json()["items"][0]["item_id"]
    source_path = f"/api/v1/suppliers/{sid}/price-list-versions/{version}/items/{item_id}"
    async with AsyncClient(transport=ASGITransport(app=api_app), base_url="http://test") as other:
        await _register(other)
        assert (await other.get(BASE)).json()["total"] == 0
        assert (await other.get(f"{BASE}/brands")).json()["items"] == []
        foreign = await other.get(BASE, params={"supplier_id": sid})
        missing = await other.get(BASE, params={"supplier_id": str(uuid4())})
        assert foreign.status_code == missing.status_code == 404
        assert foreign.json()["error"] == missing.json()["error"]
        assert (await other.get(f"{BASE}/brands", params={"supplier_id": sid})).status_code == 404
        assert (await other.get(source_path)).status_code == 404
    assert (await api_client.get(source_path.replace(version, str(uuid4())))).status_code == 404
    for active in (False, True):
        changed = await api_client.patch(
            f"/api/v1/suppliers/{sid}",
            headers=_csrf_headers(api_client),
            json={"is_active": active},
        )
        assert changed.status_code == 200
        assert (await api_client.get(BASE)).json()["total"] == (2 if active else 0)
        assert (await api_client.get(source_path)).status_code == 200
    async with api_app.state.database.session_factory.begin() as session:
        await session.execute(
            update(OrganizationMembershipRecord)
            .where(
                OrganizationMembershipRecord.organization_id
                == UUID(str(account["organization"]["id"]))
            )
            .values(role="OPERATOR")
        )
    assert (await api_client.get(BASE)).status_code == 200
    assert (await api_client.get(source_path)).status_code == 200


@pytest.mark.anyio
async def test_current_price_read_keeps_one_snapshot_during_real_approval(
    api_client: AsyncClient,
    api_app: FastAPI,
) -> None:
    account = await _register(api_client)
    sid = await _create_supplier(api_client)
    first = await _version(api_client, sid, _v1_rows())
    await _approve(api_client, sid, first, None)
    following = await _version(api_client, sid, _v3_rows(), first)
    paused, resume = asyncio.Event(), asyncio.Event()

    class PausingReader(SqlAlchemyCurrentPriceReader):
        async def _page_items(
            self,
            session: AsyncSession,
            query: Select[tuple[object, ...]],
            limit: int,
            offset: int,
        ) -> tuple[CatalogItem, ...]:
            assert await session.scalar(text("SHOW transaction_isolation")) == "repeatable read"
            assert await session.scalar(text("SHOW transaction_read_only")) == "on"
            paused.set()
            await resume.wait()
            return await super()._page_items(session, query, limit, offset)

    reader = PausingReader(api_app.state.database.session_factory)
    pending = asyncio.create_task(
        reader.search(
            organization_id=UUID(str(account["organization"]["id"])),
            filters=CurrentPriceFilters(query=normalize_current_price_query("")),
        )
    )
    await asyncio.wait_for(paused.wait(), timeout=10)
    try:
        await _approve(api_client, sid, following, first)
    finally:
        resume.set()
    snapshot = await asyncio.wait_for(pending, timeout=10)
    assert snapshot.total == 2
    assert {item.version.id for item in snapshot.items} == {UUID(first)}
    assert {item.product_code_raw for item in snapshot.items} == {"0001", "SW-001"}
    assert {row["version"]["id"] for row in (await api_client.get(BASE)).json()["items"]} == {
        following
    }


@pytest.mark.anyio
async def test_current_price_invalid_pointer_does_not_fallback(
    api_client: AsyncClient,
    api_app: FastAPI,
) -> None:
    await _register(api_client)
    sid = await _create_supplier(api_client)
    first = await _version(api_client, sid, _v1_rows())
    await _approve(api_client, sid, first, None)
    ready = await _version(api_client, sid, _v2_rows(), first)
    async with api_app.state.database.session_factory.begin() as session:
        await session.execute(
            update(CurrentPriceListVersionRecord)
            .where(CurrentPriceListVersionRecord.supplier_id == UUID(sid))
            .values(version_id=UUID(ready))
        )
    result = await api_client.get(BASE)
    assert result.status_code == 409
    assert result.json()["error"]["code"] == "CURRENT_PRICE_VERSION_INVALID"
    assert result.json()["error"]["details"] == {}
    assert (await api_client.get(f"{BASE}/brands")).status_code == 409


@pytest.mark.anyio
async def test_current_price_search_indexes_and_openapi(api_app: FastAPI) -> None:
    async with api_app.state.database.session_factory() as session:
        indexes = (
            await session.execute(
                text(
                    "SELECT indexname, indexdef FROM pg_indexes "
                    "WHERE tablename = 'price_list_items'"
                )
            )
        ).all()
        definitions = dict(indexes)
        for name in ("ix_price_list_items_code_trgm", "ix_price_list_items_name_trgm"):
            assert "USING gin" in definitions[name]
            assert "gin_trgm_ops" in definitions[name]
        assert "ix_price_list_items_tenant_version_brand" not in definitions
    paths = api_app.openapi()["paths"]
    assert paths[BASE]["get"]["responses"]["200"]
    assert paths[f"{BASE}/brands"]["get"]["responses"]["200"]
    source = "/api/v1/suppliers/{supplier_id}/price-list-versions/{version_id}/items/{item_id}"
    assert paths[source]["get"]["responses"]["404"]
