import { CurrentPriceFiltersSchema, type CurrentPriceFilters } from "./current-prices.schema";

export function currentPriceQueryParams(filters: CurrentPriceFilters): URLSearchParams {
  const value = CurrentPriceFiltersSchema.parse(filters);
  const query = new URLSearchParams({ limit: String(value.limit), offset: String(value.offset) });
  if (value.q) query.set("q", value.q);
  if (value.supplierId) query.set("supplier_id", value.supplierId);
  if (value.brand) query.set("brand", value.brand);
  if (value.availability) query.set("availability", value.availability);
  return query;
}
