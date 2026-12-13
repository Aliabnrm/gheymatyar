"""Run only on an isolated *_test or *_benchmark database with APP_ENV=test.

Seed canonical Import rows directly to exclude XLSX parsing from read benchmarks.
Version creation and approval use normal APIs; no pointer is patched by this script.
No database cleanup is performed. Each invocation creates independent test organizations.
"""

import asyncio
import json
import logging
import platform
from datetime import UTC, datetime
from math import ceil
from statistics import median
from time import perf_counter
from typing import Any
from uuid import UUID, uuid4

from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy import event, insert, text
from sqlalchemy.engine import make_url

from app.core.config import AppEnvironment, Settings
from app.main import create_app
from app.modules.price_lists.application.current_price_dto import CurrentPriceFilters
from app.modules.price_lists.domain.current_price_search import normalize_current_price_query
from app.modules.price_lists.domain.normalization import normalize_product_name
from app.modules.price_lists.infrastructure.current_price_reader import _filtered_query
from app.modules.price_lists.infrastructure.import_orm import (
    ExtractedRowRecord,
    ImportRunRecord,
    SourceDocumentRecord,
)
from app.modules.price_lists.infrastructure.version_orm import PriceListVersionItemRecord as Item
from app.modules.suppliers.infrastructure.orm import SupplierRecord as Supplier
from tests.integration.test_current_prices_api import _approve
from tests.integration.test_price_list_imports_api import _create_supplier, _register
from tests.integration.test_price_list_versions_api import _create_version


def _plan_summary(document: list[dict[str, Any]]) -> dict[str, object]:
    """Keep measured plan evidence compact without embedding tenant identifiers or SQL."""
    root = document[0]
    indexes: set[str] = set()
    nodes: list[str] = []

    def visit(node: dict[str, Any]) -> None:
        nodes.append(str(node["Node Type"]))
        if "Index Name" in node:
            indexes.add(str(node["Index Name"]))
        for child in node.get("Plans", []):
            visit(child)

    visit(root["Plan"])
    return {
        "planning_ms": root["Planning Time"],
        "execution_ms": root["Execution Time"],
        "actual_rows": root["Plan"]["Actual Rows"],
        "indexes": sorted(indexes),
        "node_types": sorted(set(nodes)),
        "shared_hit_blocks": root["Plan"]["Shared Hit Blocks"],
    }


async def seed_version(
    app: FastAPI,
    client: AsyncClient,
    org: UUID,
    actor: UUID,
    sid: str,
    count: int,
    previous: str | None,
    price_base: int = 100000,
) -> str:
    """Prepare a synthetic draft, then exercise the real snapshot creation endpoint."""
    now = datetime.now(UTC)
    document, run, supplier = uuid4(), uuid4(), UUID(sid)
    scope = {"organization_id": org, "supplier_id": supplier}
    async with app.state.database.session_factory.begin() as session:
        session.add(
            SourceDocumentRecord(
                id=document,
                **scope,
                uploaded_by_user_id=actor,
                original_filename="benchmark.xlsx",
                object_key=f"benchmark/{document}.xlsx",
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                size_bytes=1000,
                sha256_hex=uuid4().hex + uuid4().hex,
                created_at=now,
            )
        )
        await session.flush()
        session.add(
            ImportRunRecord(
                id=run,
                **scope,
                source_document_id=document,
                created_by_user_id=actor,
                status="DRAFT",
                row_count=count,
                created_at=now,
                completed_at=now,
            )
        )
        await session.flush()
        for start in range(0, count, 1000):
            rows = []
            for i in range(start, min(start + 1000, count)):
                name = f"کابل یک 12 مدل {i:05}"
                rows.append(
                    {
                        "id": uuid4(),
                        **scope,
                        "import_run_id": run,
                        "source_row_number": i + 2,
                        "product_code_raw": f"C-{i:05}",
                        "product_code_normalized": f"C-{i:05}",
                        "product_name_raw": name,
                        "product_name_normalized": normalize_product_name(name),
                        "brand": f"NET-{i % 10}",
                        "unit": "عدد",
                        "pack_size": 1,
                        "price_irr": price_base + i,
                        "availability": "in_stock" if i % 2 == 0 else "limited",
                        "availability_raw": "موجود" if i % 2 == 0 else "محدود",
                        "notes": None,
                        "raw_row": {},
                        "created_at": now,
                    }
                )
            await session.execute(insert(ExtractedRowRecord), rows)
    result = await _create_version(client, sid, str(run), previous)
    assert result.status_code == 201, result.text
    return str(result.json()["id"])


async def main() -> None:
    settings = Settings(_env_file=None)
    database_name = make_url(settings.database_url).database or ""
    if settings.app_env is not AppEnvironment.TEST or not database_name.endswith(
        ("_test", "_benchmark")
    ):
        raise SystemExit("Use APP_ENV=test and an isolated database ending in _test or _benchmark.")
    app = create_app(settings)
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("app.core.middleware").setLevel(logging.WARNING)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        account = await _register(client)
        org, actor = UUID(str(account["organization"]["id"])), UUID(str(account["user"]["id"]))
        suppliers = []
        versions = []
        for n, count in enumerate((3334, 3333, 3333)):
            sid = await _create_supplier(client, f"benchmark supplier {n}")
            old = await seed_version(app, client, org, actor, sid, 100, None)
            await _approve(client, sid, old, None)
            current = await seed_version(app, client, org, actor, sid, count, old)
            await _approve(client, sid, current, old)
            rejected = await seed_version(app, client, org, actor, sid, 50, current)
            rejection = await client.post(
                f"/api/v1/suppliers/{sid}/price-list-versions/{rejected}/reject",
                headers={"X-CSRF-Token": client.cookies["gheymatyar_csrf"]},
                json={"confirm_rejection": True, "reason": "benchmark"},
            )
            assert rejection.status_code == 200
            ready = await seed_version(app, client, org, actor, sid, 50, rejected)
            suppliers.append(sid)
            versions.append((current, ready))
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as other:
            foreign = await _register(other)
            sid = await _create_supplier(other, "foreign benchmark supplier")
            version = await seed_version(
                app,
                other,
                UUID(str(foreign["organization"]["id"])),
                UUID(str(foreign["user"]["id"])),
                sid,
                100,
                None,
            )
            await _approve(other, sid, version, None)
        async with app.state.database.engine.begin() as connection:
            await connection.execute(text("ANALYZE"))
            pg_version = await connection.scalar(text("SHOW server_version"))

        cases = {
            "first": {},
            "exact_code": {"q": "C-00123"},
            "substring_code": {"q": "0123"},
            "persian_name": {"q": "كابل يک ۱۲"},
            "combined": {
                "q": "کابل",
                "brand": "NET-2",
                "supplier_id": suppliers[0],
                "availability": "in_stock",
            },
            "empty": {"q": "not-present"},
            "deep": {"offset": "9950"},
        }
        metrics = {}
        counter = [0]

        def count_sql(*args: object) -> None:
            counter[0] += 1

        event.listen(app.state.database.engine.sync_engine, "before_cursor_execute", count_sql)
        for name, params in cases.items():
            durations = []
            counts = []
            size = 0
            for iteration in range(35):
                counter[0] = 0
                started = perf_counter()
                response = await client.get("/api/v1/current-prices", params=params)
                elapsed = (perf_counter() - started) * 1000
                assert response.status_code == 200, response.text
                assert len(response.json()["items"]) <= 50
                if name in ("first", "deep"):
                    assert response.json()["total"] == 10000
                if iteration >= 5:
                    durations.append(elapsed)
                    counts.append(counter[0])
                size = len(response.content)
            metrics[name] = {
                "p50_ms": round(median(durations), 2),
                "p95_ms": round(sorted(durations)[ceil(len(durations) * 0.95) - 1], 2),
                "bytes": size,
                "sql_including_auth_and_transaction": max(counts),
            }
        event.remove(app.state.database.engine.sync_engine, "before_cursor_execute", count_sql)
        # New approval is real, not an UPDATE of the pointer in benchmark setup.
        replacement = await seed_version(
            app, client, org, actor, suppliers[0], 3334, versions[0][1], price_base=200000
        )
        await _approve(client, suppliers[0], replacement, versions[0][0])
        refreshed = await client.get(
            "/api/v1/current-prices", params={"q": "C-00123", "supplier_id": suppliers[0]}
        )
        assert refreshed.status_code == 200
        assert refreshed.json()["items"][0]["version"]["id"] == replacement
        assert refreshed.json()["items"][0]["price_irr"] == 200123
        plans = {}
        async with app.state.database.session_factory() as session:
            for name, q in (("exact_code", "C-00123"), ("name", "کابل یک 12")):
                statement = _filtered_query(
                    org, CurrentPriceFilters(query=normalize_current_price_query(q))
                )
                statement = statement.order_by(
                    Supplier.normalized_name, Item.product_code_normalized, Item.id
                ).limit(50)
                sql = str(
                    statement.compile(
                        dialect=app.state.database.engine.dialect,
                        compile_kwargs={"literal_binds": True},
                    )
                )
                result = await session.execute(
                    text("EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) " + sql)
                )
                plans[name] = _plan_summary(result.scalar_one())
        print(
            json.dumps(
                {
                    "platform": platform.platform(),
                    "machine": platform.machine(),
                    "postgresql": pg_version,
                    "current_items": 10000,
                    "suppliers": 3,
                    "history_items_before_replacement": 600,
                    "foreign_items": 100,
                    "after_approval": "replacement version and price verified through search API",
                    "transport": "in-process ASGI, real PostgreSQL; no network latency",
                    "storage": "not used; benchmark drafts seeded, not uploaded",
                    "warmup": 5,
                    "iterations": 30,
                    "metrics": metrics,
                    "plans": plans,
                },
                ensure_ascii=False,
                indent=2,
            )
        )
    await app.state.database.dispose()
    await app.state.document_storage.close()


if __name__ == "__main__":
    asyncio.run(main())
