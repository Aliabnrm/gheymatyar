import { z } from "zod";
import {
  CurrentPriceFiltersSchema,
  EMPTY_CURRENT_PRICE_FORM,
  type CurrentPriceFilters,
} from "@/services/current-prices/current-prices.schema";
import { currentPriceQueryParams } from "@/services/current-prices/current-prices.params";

export type CurrentPriceSearchParams = Record<string, string | string[] | undefined>;
const PageNumber = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().nonnegative());

export function parseCurrentPriceSearchParams(params: CurrentPriceSearchParams) {
  const limit =
    params.limit === undefined
      ? { success: true as const, data: 50 }
      : PageNumber.safeParse(params.limit);
  const offset =
    params.offset === undefined
      ? { success: true as const, data: 0 }
      : PageNumber.safeParse(params.offset);
  return CurrentPriceFiltersSchema.safeParse({
    q: params.q ?? "",
    supplierId: params.supplier_id ?? "",
    brand: params.brand ?? "",
    availability: params.availability ?? "",
    limit: limit.success ? limit.data : NaN,
    offset: offset.success ? offset.data : NaN,
  });
}

export function currentPricesHref(filters: CurrentPriceFilters): string {
  return `/current-prices?${currentPriceQueryParams(filters)}`;
}
export const DEFAULT_CURRENT_PRICE_FILTERS: CurrentPriceFilters = {
  ...EMPTY_CURRENT_PRICE_FORM,
  limit: 50,
  offset: 0,
};
