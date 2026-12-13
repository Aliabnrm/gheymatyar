from typing import Protocol
from uuid import UUID

from .current_price_dto import (
    CatalogItem,
    CurrentPriceBrandPage,
    CurrentPriceFilters,
    CurrentPricePage,
)


class CurrentPriceReader(Protocol):
    async def search(
        self, *, organization_id: UUID, filters: CurrentPriceFilters
    ) -> CurrentPricePage: ...

    async def brands(
        self,
        *,
        organization_id: UUID,
        supplier_id: UUID | None,
        search: str,
        limit: int,
        offset: int,
    ) -> CurrentPriceBrandPage: ...

    async def item_source(
        self, *, organization_id: UUID, supplier_id: UUID, version_id: UUID, item_id: UUID
    ) -> CatalogItem | None: ...
