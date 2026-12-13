import { apiRequest } from "@/core/api/api-client";
import {
  CurrentPriceBrandPageSchema,
  CurrentPricePageSchema,
  VersionItemSourceSchema,
  type CurrentPriceFilters,
} from "./current-prices.schema";
import { currentPriceQueryParams } from "./current-prices.params";

export function searchCurrentPricesApi(filters: CurrentPriceFilters, signal?: AbortSignal) {
  return apiRequest({
    path: `/api/v1/current-prices?${currentPriceQueryParams(filters)}`,
    responseSchema: CurrentPricePageSchema,
    signal,
  });
}

export function listCurrentPriceBrandsApi(
  supplierId: string,
  q: string,
  offset: number,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ q, offset: String(offset), limit: "20" });
  if (supplierId) params.set("supplier_id", supplierId);
  return apiRequest({
    path: `/api/v1/current-prices/brands?${params}`,
    responseSchema: CurrentPriceBrandPageSchema,
    signal,
  });
}

export function getVersionItemSourceApi(
  supplierId: string,
  versionId: string,
  itemId: string,
  signal?: AbortSignal,
) {
  return apiRequest({
    path: `/api/v1/suppliers/${encodeURIComponent(supplierId)}/price-list-versions/${encodeURIComponent(versionId)}/items/${encodeURIComponent(itemId)}`,
    responseSchema: VersionItemSourceSchema,
    signal,
  });
}
