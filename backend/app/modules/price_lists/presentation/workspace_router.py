from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.dependencies import get_database_runtime
from app.infrastructure.database import DatabaseRuntime
from app.modules.accounts.domain.enums import OrganizationRole
from app.modules.accounts.domain.models import CurrentAccountContext
from app.modules.accounts.presentation.dependencies import require_roles

from ..application.workspace_views import WorkspaceFilter, WorkspaceOverview, WorkspacePage
from ..infrastructure.workspace_reader import WorkspaceReader

router = APIRouter(prefix="/workspace", tags=["price-list-workspace"])
Account = Annotated[
    CurrentAccountContext, Depends(require_roles(OrganizationRole.OWNER, OrganizationRole.OPERATOR))
]


def get_reader(
    database: Annotated[DatabaseRuntime, Depends(get_database_runtime)],
) -> WorkspaceReader:
    return WorkspaceReader(database.session_factory)


Reader = Annotated[WorkspaceReader, Depends(get_reader)]


@router.get("/overview", summary="نمای کلی لیست‌های قیمت سازمان")
async def overview(current: Account, reader: Reader) -> WorkspaceOverview:
    return await reader.overview(current.account.organization_id)


@router.get("/records", summary="تاریخچه اجراهای ورود و صف نسخه‌های قابل بررسی")
async def records(
    current: Account,
    reader: Reader,
    view: WorkspaceFilter = "all",
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> WorkspacePage:
    return await reader.page(current.account.organization_id, view, limit, offset)
