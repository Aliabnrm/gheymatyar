import type { CurrentPriceFilters } from "./current-prices.schema";

export const currentPriceKeys = {
  all: ["current-prices"] as const,
  search: (filters: CurrentPriceFilters) => ["current-prices", "search", filters] as const,
  brands: (supplierId: string, q: string, offset: number) =>
    ["current-prices", "brands", supplierId, q, offset] as const,
  source: (supplierId: string, versionId: string, itemId: string) =>
    ["current-prices", "source", supplierId, versionId, itemId] as const,
};
