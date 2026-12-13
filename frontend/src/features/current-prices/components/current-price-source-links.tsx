import Link from "next/link";
import type { VersionItemSource } from "@/services/current-prices";
import { formatInteger } from "@/utils/format";
import { currentPriceSourceHref, currentPriceVersionHref } from "../model/current-price-links";

export function CurrentPriceSourceLinks({ item }: { item: VersionItemSource }) {
  return (
    <div className="grid gap-2 text-sm">
      <Link
        className="text-primary underline"
        href={currentPriceVersionHref(item)}
        aria-label={`مشاهده نسخه ${formatInteger(item.version.versionNumber)}`}
      >
        مشاهده نسخه {formatInteger(item.version.versionNumber)}
      </Link>
      <Link className="text-primary underline" href={currentPriceSourceHref(item)}>
        ردیف منبع {formatInteger(item.source.sourceRowNumber)}
      </Link>
    </div>
  );
}
