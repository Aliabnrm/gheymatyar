import type { VersionItemSource } from "@/services/current-prices/current-prices.schema";

export function currentPriceVersionHref(item: VersionItemSource): string {
  return `/suppliers/${item.supplier.id}/price-list-versions/${item.version.id}`;
}
export function currentPriceSourceHref(item: VersionItemSource): string {
  return `${currentPriceVersionHref(item)}?item_id=${encodeURIComponent(item.itemId)}#source-item`;
}
