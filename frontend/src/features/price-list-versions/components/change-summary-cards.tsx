import type { ComparisonSummary } from "@/services/price-list-shared/price-list-change.schema";
import { formatInteger } from "@/utils/format";

export function ChangeSummaryCards({ summary }: { summary: ComparisonSummary }) {
  const cards = [
    ["کالای جدید", summary.added],
    ["حذف‌شده", summary.removed],
    ["افزایش قیمت", summary.price_increased],
    ["کاهش قیمت", summary.price_decreased],
    ["تغییر اطلاعات", summary.metadata_only_changed],
    ["تغییر پرخطر", summary.high_risk],
    ["بدون تغییر", summary.unchanged],
  ] as const;

  return (
    <dl
      className="flex flex-wrap gap-x-5 gap-y-2 rounded-xl border bg-card px-4 py-3"
      aria-label="خلاصه تغییرات"
    >
      {cards.map(([label, value]) => (
        <div key={label} className="inline-flex items-baseline gap-2">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="font-bold tabular-nums">{formatInteger(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
