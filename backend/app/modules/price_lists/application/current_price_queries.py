from uuid import UUID

from ..domain.normalization import normalize_persian_text
from ..domain.version_errors import PriceListVersionError, PriceListVersionErrorCode
from .current_price_dto import (
    CatalogItem,
    CurrentPriceBrandPage,
    CurrentPriceFilters,
    CurrentPricePage,
)
from .current_price_ports import CurrentPriceReader


class SearchCurrentPrices:
    def __init__(self, reader: CurrentPriceReader) -> None:
        self._reader = reader

    async def execute(
        self, *, organization_id: UUID, filters: CurrentPriceFilters
    ) -> CurrentPricePage:
        return await self._reader.search(organization_id=organization_id, filters=filters)


class ListCurrentPriceBrands:
    def __init__(self, reader: CurrentPriceReader) -> None:
        self._reader = reader

    async def execute(
        self,
        *,
        organization_id: UUID,
        supplier_id: UUID | None,
        search: str,
        limit: int,
        offset: int,
    ) -> CurrentPriceBrandPage:
        return await self._reader.brands(
            organization_id=organization_id,
            supplier_id=supplier_id,
            search=normalize_persian_text(search),
            limit=limit,
            offset=offset,
        )


class GetVersionItemSource:
    def __init__(self, reader: CurrentPriceReader) -> None:
        self._reader = reader

    async def execute(
        self, *, organization_id: UUID, supplier_id: UUID, version_id: UUID, item_id: UUID
    ) -> CatalogItem:
        item = await self._reader.item_source(
            organization_id=organization_id,
            supplier_id=supplier_id,
            version_id=version_id,
            item_id=item_id,
        )
        if item is None:
            raise PriceListVersionError(
                PriceListVersionErrorCode.PRICE_LIST_VERSION_NOT_FOUND,
                "نسخه یا ردیف قیمت موردنظر پیدا نشد.",
            )
        return item
