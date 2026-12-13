from uuid import UUID

from ..domain.normalization import clean_supplier_text
from .dto import SupplierPage, SupplierStatusFilter
from .ports import SupplierStore


class ListSuppliers:
    def __init__(self, store: SupplierStore) -> None:
        self._store = store

    async def execute(
        self,
        *,
        organization_id: UUID,
        status: SupplierStatusFilter,
        limit: int,
        offset: int,
        search: str = "",
    ) -> SupplierPage:
        return await self._store.list(
            organization_id=organization_id,
            status=status,
            search=clean_supplier_text(search).casefold(),
            limit=limit,
            offset=offset,
        )
