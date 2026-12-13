from uuid import UUID

from sqlalchemy import and_, func, select, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker
from sqlalchemy.orm import aliased
from sqlalchemy.sql.selectable import Subquery

from app.modules.suppliers.infrastructure.orm import SupplierRecord as Supplier

from ..application.workspace_views import (
    WorkspaceFilter,
    WorkspaceOverview,
    WorkspacePage,
    WorkspaceRecord,
)
from .approval_orm import PriceListVersionReviewRecord as Review
from .import_orm import ImportRunRecord as Run
from .import_orm import SourceDocumentRecord as Document
from .version_orm import PriceListVersionRecord as Version


def _records(org: UUID, view: WorkspaceFilter) -> Subquery:
    query = (
        select(
            Supplier.id.label("supplier_id"),
            Supplier.name.label("supplier_name"),
            Run.id.label("import_id"),
            Document.original_filename.label("filename"),
            Run.created_at.label("imported_at"),
            Run.row_count,
            Run.status.label("import_status"),
            Version.id.label("version_id"),
            Review.status.label("review_status"),
        )
        .select_from(Run)
        .join(Supplier, and_(Supplier.organization_id == org, Supplier.id == Run.supplier_id))
        .join(
            Document,
            and_(
                Document.organization_id == org,
                Document.supplier_id == Supplier.id,
                Document.id == Run.source_document_id,
            ),
        )
        .outerjoin(
            Version,
            and_(
                Version.organization_id == org,
                Version.supplier_id == Supplier.id,
                Version.source_import_id == Run.id,
            ),
        )
        .outerjoin(
            Review,
            and_(
                Review.organization_id == org,
                Review.supplier_id == Supplier.id,
                Review.version_id == Version.id,
            ),
        )
        .where(Run.organization_id == org)
    )
    if view == "queue":
        newer = aliased(Version)
        has_newer = (
            select(newer.id)
            .where(
                newer.organization_id == org,
                newer.supplier_id == Version.supplier_id,
                newer.version_number > Version.version_number,
            )
            .correlate(Version)
            .exists()
        )
        query = query.where(
            Supplier.is_active,
            Run.status == "DRAFT",
            Review.status == "READY_FOR_REVIEW",
            ~has_newer,
        )
    elif view in ("approved", "rejected"):
        query = query.where(Review.status == view.upper())
    elif view in ("draft", "failed"):
        query = query.where(Version.id.is_(None), Run.status == view.upper())
    return query.subquery()


async def _count(session: AsyncSession, records: Subquery) -> int:
    return int((await session.execute(select(func.count()).select_from(records))).scalar_one())


async def _items(
    session: AsyncSession, records: Subquery, limit: int, offset: int
) -> list[WorkspaceRecord]:
    rows = await session.execute(
        select(records)
        .order_by(records.c.imported_at.desc(), records.c.import_id.desc())
        .limit(limit)
        .offset(offset)
    )
    return [WorkspaceRecord(**row) for row in rows.mappings()]


class WorkspaceReader:
    def __init__(self, sessions: async_sessionmaker[AsyncSession]) -> None:
        self.sessions = sessions

    async def page(
        self, org: UUID, view: WorkspaceFilter, limit: int, offset: int
    ) -> WorkspacePage:
        records = _records(org, view)
        async with self.sessions.begin() as session:
            await session.execute(text("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY"))
            return WorkspacePage(
                await _items(session, records, limit, offset), await _count(session, records)
            )

    async def overview(self, org: UUID) -> WorkspaceOverview:
        records = _records(org, "all")
        pending = _records(org, "queue")
        async with self.sessions.begin() as session:
            await session.execute(text("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY"))
            active = await session.scalar(
                select(func.count(Supplier.id)).where(
                    Supplier.organization_id == org, Supplier.is_active
                )
            )
            return WorkspaceOverview(
                active_suppliers=int(active or 0),
                total_imports=await _count(session, records),
                pending_versions=await _count(session, pending),
                approved_versions=await _count(session, _records(org, "approved")),
                queue=await _items(session, pending, 5, 0),
                recent=await _items(session, records, 4, 0),
            )
