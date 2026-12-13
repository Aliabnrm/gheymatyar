from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from ..application.current_price_dto import CurrentPriceFilters
from ..domain.current_price_search import normalize_current_price_query
from ..domain.models import Availability


class CatalogSupplierResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")
    id: UUID
    name: str


class CatalogVersionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")
    id: UUID
    version_number: Annotated[int, Field(gt=0)]
    created_at: datetime
    approved_at: datetime | None


class ApprovedCatalogVersionResponse(CatalogVersionResponse):
    approved_at: datetime


class CatalogSourceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")
    import_id: UUID
    source_row_number: Annotated[int, Field(gt=0)]
    filename: str
    sheet_name: str | None


class VersionItemSourceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")
    item_id: UUID
    supplier: CatalogSupplierResponse
    product_code_raw: str
    product_name_raw: str
    brand: str | None
    availability: Availability
    price_irr: Annotated[int, Field(gt=0)]
    unit: str | None
    pack_size: Annotated[int, Field(gt=0)] | None
    version: CatalogVersionResponse
    source: CatalogSourceResponse


class CurrentPriceItemResponse(VersionItemSourceResponse):
    version: ApprovedCatalogVersionResponse


class CurrentPricePageResponse(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        extra="forbid",
        json_schema_extra={
            "examples": [
                {
                    "items": [
                        {
                            "item_id": "11111111-1111-4111-8111-111111111111",
                            "supplier": {
                                "id": "22222222-2222-4222-8222-222222222222",
                                "name": "تأمین‌کننده آزمایشی",
                            },
                            "product_code_raw": "0001",
                            "product_name_raw": "سوکت شبکه",
                            "brand": "NET",
                            "availability": "in_stock",
                            "price_irr": 100000,
                            "unit": "بسته",
                            "pack_size": 100,
                            "version": {
                                "id": "33333333-3333-4333-8333-333333333333",
                                "version_number": 1,
                                "created_at": "2026-12-13T07:00:00Z",
                                "approved_at": "2026-12-13T08:00:00Z",
                            },
                            "source": {
                                "import_id": "44444444-4444-4444-8444-444444444444",
                                "source_row_number": 2,
                                "filename": "supplier-v1.xlsx",
                                "sheet_name": "Prices",
                            },
                        }
                    ],
                    "total": 1,
                    "limit": 50,
                    "offset": 0,
                    "retrieved_at": "2026-12-13T08:05:00Z",
                },
                {
                    "items": [],
                    "total": 0,
                    "limit": 50,
                    "offset": 0,
                    "retrieved_at": "2026-12-13T08:00:00Z",
                },
            ]
        },
    )
    items: list[CurrentPriceItemResponse]
    total: int
    limit: int
    offset: int
    retrieved_at: datetime


class CurrentPriceBrandPageResponse(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        extra="forbid",
        json_schema_extra={"examples": [{"items": ["NET"], "total": 1, "limit": 20, "offset": 0}]},
    )
    items: list[str]
    total: int
    limit: int
    offset: int


class CurrentPriceSearchParams(BaseModel):
    model_config = ConfigDict(extra="forbid")
    q: str = Field(default="", max_length=120, examples=["0001", "کابل"])
    supplier_id: UUID | None = None
    brand: str | None = Field(default=None, max_length=255)
    availability: Availability | None = None
    limit: int = Field(default=50, ge=1, le=100)
    offset: int = Field(default=0, ge=0)

    def to_filters(self) -> CurrentPriceFilters:
        return CurrentPriceFilters(
            query=normalize_current_price_query(self.q),
            supplier_id=self.supplier_id,
            brand=self.brand or None,
            availability=self.availability,
            limit=self.limit,
            offset=self.offset,
        )


class CurrentPriceBrandParams(BaseModel):
    model_config = ConfigDict(extra="forbid")
    q: str = Field(default="", max_length=120)
    supplier_id: UUID | None = None
    limit: int = Field(default=20, ge=1, le=100)
    offset: int = Field(default=0, ge=0)
