from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import RowMapping, Select, and_, case, func, or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.modules.suppliers.domain.errors import SupplierError, SupplierErrorCode
from app.modules.suppliers.infrastructure.orm import SupplierRecord as Supplier

from ..application.current_price_dto import (
    CatalogItem,
    CatalogSource,
    CatalogSupplier,
    CatalogVersion,
    CurrentPriceBrandPage,
    CurrentPriceFilters,
    CurrentPricePage,
)
from ..domain.approval_errors import PriceListApprovalError, PriceListApprovalErrorCode
from ..domain.models import Availability
from .approval_orm import CurrentPriceListVersionRecord as Current
from .approval_orm import PriceListVersionReviewRecord as Review
from .import_orm import ImportRunRecord as Run
from .import_orm import SourceDocumentRecord as Document
from .version_orm import PriceListVersionItemRecord as Item
from .version_orm import PriceListVersionRecord as Version


def _item_query(organization_id: UUID) -> Select[tuple[object, ...]]:
    return (
        select(
            Item.id.label("item_id"),
            Supplier.id.label("supplier_id"),
            Supplier.name.label("supplier_name"),
            Item.product_code_raw,
            Item.product_name_raw,
            Item.brand,
            Item.availability,
            Item.price_irr,
            Item.unit,
            Item.pack_size,
            Version.id.label("version_id"),
            Version.version_number,
            Version.created_at.label("version_created_at"),
            case((Review.status == "APPROVED", Review.decided_at)).label("approved_at"),
            Version.source_import_id,
            Item.source_row_number,
            Document.original_filename.label("filename"),
            func.coalesce(
                Run.mapping_snapshot["used_mapping"]["sheet_name"].astext,
                Run.mapping_snapshot["detected_mapping"]["sheet_name"].astext,
            ).label("sheet_name"),
        )
        .select_from(Item)
        .join(
            Version,
            and_(
                Version.organization_id == organization_id,
                Version.supplier_id == Item.supplier_id,
                Version.id == Item.version_id,
            ),
        )
        .join(
            Supplier,
            and_(
                Supplier.organization_id == organization_id,
                Supplier.id == Item.supplier_id,
            ),
        )
        .join(
            Review,
            and_(
                Review.organization_id == organization_id,
                Review.supplier_id == Item.supplier_id,
                Review.version_id == Item.version_id,
            ),
        )
        .join(
            Run,
            and_(
                Run.organization_id == organization_id,
                Run.supplier_id == Item.supplier_id,
                Run.id == Version.source_import_id,
            ),
        )
        .join(
            Document,
            and_(
                Document.organization_id == organization_id,
                Document.supplier_id == Item.supplier_id,
                Document.id == Run.source_document_id,
            ),
        )
        .where(Item.organization_id == organization_id)
    )


def _current_query(organization_id: UUID) -> Select[tuple[object, ...]]:
    return (
        _item_query(organization_id)
        .join(
            Current,
            and_(
                Current.organization_id == organization_id,
                Current.supplier_id == Item.supplier_id,
                Current.version_id == Item.version_id,
            ),
        )
        .where(Supplier.is_active, Review.status == "APPROVED")
    )


def _filtered_query(
    organization_id: UUID, filters: CurrentPriceFilters
) -> Select[tuple[object, ...]]:
    query = _current_query(organization_id)
    if filters.supplier_id is not None:
        query = query.where(Item.supplier_id == filters.supplier_id)
    if filters.brand:
        query = query.where(Item.brand == filters.brand)
    if filters.availability is not None:
        query = query.where(Item.availability == filters.availability.value)
    if filters.query.code:
        query = query.where(
            or_(
                Item.product_code_normalized.contains(filters.query.code, autoescape=True),
                Item.product_name_normalized.contains(filters.query.name, autoescape=True),
            )
        )
    return query


def _to_item(row: RowMapping) -> CatalogItem:
    return CatalogItem(
        item_id=row["item_id"],
        supplier=CatalogSupplier(id=row["supplier_id"], name=row["supplier_name"]),
        product_code_raw=row["product_code_raw"],
        product_name_raw=row["product_name_raw"],
        brand=row["brand"],
        availability=Availability(row["availability"]),
        price_irr=row["price_irr"],
        unit=row["unit"],
        pack_size=row["pack_size"],
        version=CatalogVersion(
            id=row["version_id"],
            version_number=row["version_number"],
            created_at=row["version_created_at"],
            approved_at=row["approved_at"],
        ),
        source=CatalogSource(
            import_id=row["source_import_id"],
            source_row_number=row["source_row_number"],
            filename=row["filename"],
            sheet_name=row["sheet_name"],
        ),
    )


class SqlAlchemyCurrentPriceReader:
    def __init__(self, sessions: async_sessionmaker[AsyncSession]) -> None:
        self._sessions = sessions

    async def search(
        self, *, organization_id: UUID, filters: CurrentPriceFilters
    ) -> CurrentPricePage:
        query = _filtered_query(organization_id, filters)
        async with self._sessions.begin() as session:
            await self._prepare(session, organization_id, filters.supplier_id)
            total = int(
                (
                    await session.execute(select(func.count()).select_from(query.subquery()))
                ).scalar_one()
            )
            items = await self._page_items(session, query, filters.limit, filters.offset)
            return CurrentPricePage(
                items=items,
                total=total,
                limit=filters.limit,
                offset=filters.offset,
                retrieved_at=datetime.now(UTC),
            )

    async def _page_items(
        self, session: AsyncSession, query: Select[tuple[object, ...]], limit: int, offset: int
    ) -> tuple[CatalogItem, ...]:
        rows = await session.execute(
            query.order_by(
                Supplier.normalized_name,
                Item.product_code_normalized,
                Item.id,
            )
            .limit(limit)
            .offset(offset)
        )
        return tuple(_to_item(row) for row in rows.mappings())

    async def brands(
        self,
        *,
        organization_id: UUID,
        supplier_id: UUID | None,
        search: str,
        limit: int,
        offset: int,
    ) -> CurrentPriceBrandPage:
        query = (
            _current_query(organization_id)
            .with_only_columns(Item.brand)
            .where(
                Item.brand.is_not(None),
                Item.brand != "",
            )
        )
        if supplier_id is not None:
            query = query.where(Item.supplier_id == supplier_id)
        if search:
            query = query.where(Item.brand.icontains(search, autoescape=True))
        brands = query.distinct().subquery()
        async with self._sessions.begin() as session:
            await self._prepare(session, organization_id, supplier_id)
            total = int(
                (await session.execute(select(func.count()).select_from(brands))).scalar_one()
            )
            values = await session.scalars(
                select(brands.c.brand).order_by(brands.c.brand).limit(limit).offset(offset)
            )
            return CurrentPriceBrandPage(tuple(values.all()), total, limit, offset)

    async def item_source(
        self, *, organization_id: UUID, supplier_id: UUID, version_id: UUID, item_id: UUID
    ) -> CatalogItem | None:
        async with self._sessions.begin() as session:
            rows = await session.execute(
                _item_query(organization_id).where(
                    Item.supplier_id == supplier_id,
                    Item.version_id == version_id,
                    Item.id == item_id,
                )
            )
            row = rows.mappings().one_or_none()
            return _to_item(row) if row else None

    async def _prepare(
        self, session: AsyncSession, organization_id: UUID, supplier_id: UUID | None
    ) -> None:
        await session.execute(text("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY"))
        if supplier_id is not None:
            exists = await session.scalar(
                select(Supplier.id).where(
                    Supplier.organization_id == organization_id,
                    Supplier.id == supplier_id,
                )
            )
            if exists is None:
                raise SupplierError(SupplierErrorCode.SUPPLIER_NOT_FOUND, "تأمین‌کننده پیدا نشد.")
        invalid = (
            select(Current.version_id)
            .join(
                Supplier,
                and_(
                    Supplier.organization_id == organization_id,
                    Supplier.id == Current.supplier_id,
                ),
            )
            .outerjoin(
                Review,
                and_(
                    Review.organization_id == organization_id,
                    Review.supplier_id == Current.supplier_id,
                    Review.version_id == Current.version_id,
                ),
            )
            .where(
                Current.organization_id == organization_id,
                Supplier.is_active,
                or_(
                    Review.status.is_(None),
                    Review.status != "APPROVED",
                    Review.decided_at.is_(None),
                ),
            )
        )
        if supplier_id is not None:
            invalid = invalid.where(Current.supplier_id == supplier_id)
        if await session.scalar(invalid.limit(1)) is not None:
            raise PriceListApprovalError(
                PriceListApprovalErrorCode.CURRENT_PRICE_VERSION_INVALID,
                "اطلاعات قیمت جاری ناسازگار است؛ بررسی مسئول قیمت لازم است.",
            )
