from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.api.schemas import ApiErrorResponse
from app.modules.accounts.domain.enums import OrganizationRole
from app.modules.accounts.domain.models import CurrentAccountContext
from app.modules.accounts.presentation.dependencies import require_roles

from ..application.current_price_ports import CurrentPriceReader
from ..application.current_price_queries import (
    GetVersionItemSource,
    ListCurrentPriceBrands,
    SearchCurrentPrices,
)
from .current_price_dependencies import get_current_price_reader
from .current_price_schemas import (
    CurrentPriceBrandPageResponse,
    CurrentPriceBrandParams,
    CurrentPricePageResponse,
    CurrentPriceSearchParams,
    VersionItemSourceResponse,
)

router = APIRouter(
    tags=["current-prices"],
    responses={code: {"model": ApiErrorResponse} for code in (401, 403, 404, 409, 422, 503)},
)
Account = Annotated[
    CurrentAccountContext, Depends(require_roles(OrganizationRole.OWNER, OrganizationRole.OPERATOR))
]
Reader = Annotated[CurrentPriceReader, Depends(get_current_price_reader)]


@router.get(
    "/current-prices",
    response_model=CurrentPricePageResponse,
    summary="جست‌وجوی کالا در قیمت‌های جاری تأییدشده",
    description="فقط نسخه جاری تأییدشده تأمین‌کنندگان فعال سازمان؛ مبلغ صحیح ریالی است.",
)
async def search_current_prices(
    current: Account,
    reader: Reader,
    params: Annotated[CurrentPriceSearchParams, Query()],
) -> CurrentPricePageResponse:
    page = await SearchCurrentPrices(reader).execute(
        organization_id=current.account.organization_id,
        filters=params.to_filters(),
    )
    return CurrentPricePageResponse.model_validate(page)


@router.get(
    "/current-prices/brands",
    response_model=CurrentPriceBrandPageResponse,
    summary="گزینه‌های برند در قیمت‌های جاری تأییدشده",
)
async def list_current_price_brands(
    current: Account,
    reader: Reader,
    params: Annotated[CurrentPriceBrandParams, Query()],
) -> CurrentPriceBrandPageResponse:
    page = await ListCurrentPriceBrands(reader).execute(
        organization_id=current.account.organization_id,
        supplier_id=params.supplier_id,
        search=params.q,
        limit=params.limit,
        offset=params.offset,
    )
    return CurrentPriceBrandPageResponse.model_validate(page)


@router.get(
    "/suppliers/{supplier_id}/price-list-versions/{version_id}/items/{item_id}",
    response_model=VersionItemSourceResponse,
    summary="مشاهده ردیف مشخص و منشأ نسخه قیمت",
)
async def get_version_item_source(
    supplier_id: UUID,
    version_id: UUID,
    item_id: UUID,
    current: Account,
    reader: Reader,
) -> VersionItemSourceResponse:
    item = await GetVersionItemSource(reader).execute(
        organization_id=current.account.organization_id,
        supplier_id=supplier_id,
        version_id=version_id,
        item_id=item_id,
    )
    return VersionItemSourceResponse.model_validate(item)
