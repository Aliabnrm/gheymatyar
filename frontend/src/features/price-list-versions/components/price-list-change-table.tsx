"use client";
import { useState } from "react";
import { SourceRowDrawer, type RowSources } from "./source-row-drawer";
import { Badge } from "@/components/ui/badge";
import { PackUnitValue, ChangeFieldDetails } from "@/features/price-list-changes";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ComparisonItem } from "@/services/price-list-shared/price-list-change.schema";
import { formatInteger, formatIrr, formatPercent, formatPriceDelta } from "@/utils/format";

import { CHANGE_TYPE_LABELS } from "../model/change-type-labels";

export function PriceListChangeTable({
  items,
  sources,
}: {
  items: ComparisonItem[];
  sources?: RowSources;
}) {
  const [selected, setSelected] = useState<ComparisonItem | null>(null);
  if (items.length === 0) {
    return (
      <p className="rounded-lg border p-8 text-center text-sm text-muted-foreground">
        با فیلتر فعلی تغییری پیدا نشد.
      </p>
    );
  }
  return (
    <>
      <Table>
        <caption className="sr-only">جزئیات تغییرات نسخه قیمت</caption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">کالا</TableHead>
            <TableHead scope="col">تغییرها</TableHead>
            <TableHead scope="col">قیمت قبلی</TableHead>
            <TableHead scope="col">قیمت جدید</TableHead>
            <TableHead scope="col">اختلاف</TableHead>
            <TableHead scope="col">بسته / واحد</TableHead>
            {sources && <TableHead scope="col">منبع</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => {
            const display = item.current ?? item.previous;
            if (!display) return null;
            return (
              <TableRow key={item.product_code} className={item.is_high_risk ? "bg-amber-50" : ""}>
                <TableCell className="min-w-48 whitespace-normal">
                  <strong className="block">{display.product_name_raw}</strong>
                  <span dir="ltr" className="text-xs text-muted-foreground">
                    {item.product_code}
                  </span>
                </TableCell>
                <TableCell className="min-w-40 whitespace-normal">
                  <div className="flex flex-wrap gap-1">
                    {item.change_types.map((type) => (
                      <Badge
                        key={type}
                        variant={
                          type === "PACK_SIZE_CHANGED" || type === "UNIT_CHANGED"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {CHANGE_TYPE_LABELS[type]}
                      </Badge>
                    ))}
                  </div>
                  <ChangeFieldDetails item={item} />
                </TableCell>
                <TableCell>{formatIrr(item.previous?.price_irr ?? null)}</TableCell>
                <TableCell>{formatIrr(item.current?.price_irr ?? null)}</TableCell>
                <TableCell>
                  <span className="block">{formatPriceDelta(item.price_delta_irr)}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatPercent(item.price_change_percent)}
                  </span>
                </TableCell>
                <TableCell>
                  <PackUnitValue item={item} />
                </TableCell>
                {sources && (
                  <TableCell>
                    <button
                      type="button"
                      className="min-h-11 font-semibold text-primary underline"
                      onClick={() => setSelected(item)}
                    >
                      ردیف {formatInteger(display.source_row_number)}
                    </button>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {sources && selected && items.includes(selected) && (
        <SourceRowDrawer item={selected} sources={sources} onClose={() => setSelected(null)} />
      )}
    </>
  );
}
