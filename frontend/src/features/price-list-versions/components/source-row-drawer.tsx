import Link from "next/link";
import { WorkspaceDialog } from "@/components/shared/workspace-dialog";
import type { ComparisonItem } from "@/services/price-list-shared/price-list-change.schema";
import { formatIrr, formatInteger } from "@/utils/format";
import { ChangeFieldDetails, PackUnitValue } from "@/features/price-list-changes";
export type RowSources = { previous: string; current: string };
export function SourceRowDrawer({
  item,
  sources,
  onClose,
}: {
  item: ComparisonItem;
  sources: RowSources;
  onClose: () => void;
}) {
  return (
    <WorkspaceDialog title="جزئیات ردیف و منبع" placement="start" onClose={onClose}>
      <div className="grid gap-4 text-sm">
        <strong>
          {(item.current ?? item.previous)?.product_name_raw} · <bdi>{item.product_code}</bdi>
        </strong>
        {(["previous", "current"] as const).map((side) => {
          const row = item[side];
          if (!row) return null;
          return (
            <section className="rounded-xl border p-4" key={side}>
              <h3 className="font-bold">{side === "previous" ? "منبع قبلی" : "منبع جدید"}</h3>
              <p className="my-2">
                {formatIrr(row.price_irr)} · {row.unit ?? "واحد اعلام نشده"} ·{" "}
                {row.pack_size === null
                  ? "تعداد بسته اعلام نشده"
                  : `تعداد در بسته: ${formatInteger(row.pack_size)}`}
              </p>
              <Link
                href={sources[side]}
                onClick={onClose}
                className="font-semibold text-primary underline"
              >
                مشاهده منبع · ردیف {formatInteger(row.source_row_number)}
              </Link>
            </section>
          );
        })}
        <PackUnitValue item={item} />
        <ChangeFieldDetails item={item} />
      </div>
    </WorkspaceDialog>
  );
}
