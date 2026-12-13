from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from ..domain.current_price_search import CurrentPriceQuery
from ..domain.models import Availability


@dataclass(frozen=True, slots=True)
class CurrentPriceFilters:
    query: CurrentPriceQuery
    supplier_id: UUID | None = None
    brand: str | None = None
    availability: Availability | None = None
    limit: int = 50
    offset: int = 0


@dataclass(frozen=True, slots=True)
class CatalogSupplier:
    id: UUID
    name: str


@dataclass(frozen=True, slots=True)
class CatalogVersion:
    id: UUID
    version_number: int
    created_at: datetime
    approved_at: datetime | None


@dataclass(frozen=True, slots=True)
class CatalogSource:
    import_id: UUID
    source_row_number: int
    filename: str
    sheet_name: str | None


@dataclass(frozen=True, slots=True)
class CatalogItem:
    item_id: UUID
    supplier: CatalogSupplier
    product_code_raw: str
    product_name_raw: str
    brand: str | None
    availability: Availability
    price_irr: int
    unit: str | None
    pack_size: int | None
    version: CatalogVersion
    source: CatalogSource


@dataclass(frozen=True, slots=True)
class CurrentPricePage:
    items: tuple[CatalogItem, ...]
    total: int
    limit: int
    offset: int
    retrieved_at: datetime


@dataclass(frozen=True, slots=True)
class CurrentPriceBrandPage:
    items: tuple[str, ...]
    total: int
    limit: int
    offset: int
