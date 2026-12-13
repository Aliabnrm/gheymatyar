import pytest
from httpx import AsyncClient

from tests.integration.test_current_price_impact_api import _upload_rows, _v1_rows, _v2_rows
from tests.integration.test_price_list_imports_api import _create_supplier, _csrf_headers, _register
from tests.integration.test_price_list_versions_api import _create_version


@pytest.mark.anyio
async def test_workspace_counts_use_the_same_records_as_links(api_client: AsyncClient) -> None:
    base = "/api/v1/workspace"
    assert (await api_client.get(f"{base}/overview")).status_code == 401
    await _register(api_client)
    sid = await _create_supplier(api_client)
    first_import = await _upload_rows(api_client, sid, "first.xlsx", _v1_rows())
    first = (await _create_version(api_client, sid, first_import["id"], None)).json()
    second_import = await _upload_rows(api_client, sid, "second.xlsx", _v2_rows())
    second = (await _create_version(api_client, sid, second_import["id"], first["id"])).json()
    overview = (await api_client.get(f"{base}/overview")).json()
    assert overview["total_imports"] == 2
    assert overview["pending_versions"] == 1
    assert overview["queue"][0]["version_id"] == second["id"]
    assert overview["approved_versions"] == 0
    queue = (await api_client.get(f"{base}/records", params={"view": "queue"})).json()
    assert queue["total"] == 1
    assert queue["items"] == overview["queue"]
    assert (await api_client.get(f"{base}/records", params={"view": "queue", "offset": 1})).json()[
        "items"
    ] == []
    result = await api_client.post(
        f"/api/v1/suppliers/{sid}/price-list-versions/{second['id']}/approve",
        headers=_csrf_headers(api_client),
        json={"expected_current_version_id": None, "confirm_approval": True},
    )
    assert result.status_code == 200
    approved = (await api_client.get(f"{base}/records?view=approved")).json()
    assert approved["total"] == 1
    assert approved["items"][0]["review_status"] == "APPROVED"
    assert (await api_client.get(f"{base}/overview")).json()["pending_versions"] == 0
    api_client.cookies.clear()
    await _register(api_client)
    assert (await api_client.get(f"{base}/records")).json()["total"] == 0
    assert (await api_client.get(f"{base}/overview")).json()["recent"] == []
