"use client";
import Link from "next/link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationControls } from "@/components/shared/pagination-controls";
import type { CurrentPriceFilters } from "@/services/current-prices";
import { formatDateTime, formatPaginationRange } from "@/utils/format";
import { useCurrentPriceSearch } from "../hooks/use-current-price-search";
import {
  currentPricesHref,
  parseCurrentPriceSearchParams,
  type CurrentPriceSearchParams,
} from "../model/current-price-search-params";
import { CurrentPriceSearchForm } from "./current-price-search-form";
import { CurrentPricesTable } from "./current-prices-table";

export function CurrentPricesPage({ searchParams }: { searchParams: CurrentPriceSearchParams }) {
  const parsed = parseCurrentPriceSearchParams(searchParams);
  if (!parsed.success)
    return (
      <main className="workspace-page grid gap-4">
        <h1 className="text-2xl font-bold">قیمت جاری کالاها</h1>
        <Alert variant="destructive" role="alert">
          <AlertDescription>پارامترهای جست‌وجو معتبر نیستند؛ فیلترها را پاک کنید.</AlertDescription>
        </Alert>
        <Link className="text-primary underline" href="/current-prices">
          پاک‌کردن پارامترهای نامعتبر
        </Link>
      </main>
    );
  return <CurrentPriceResults key={currentPricesHref(parsed.data)} filters={parsed.data} />;
}

function CurrentPriceResults({ filters }: { filters: CurrentPriceFilters }) {
  const search = useCurrentPriceSearch(filters);
  const { query } = search;
  return (
    <main className="workspace-page grid gap-6" dir="rtl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">قیمت جاری کالاها</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            قیمت‌ها تأیید داخلی شده‌اند؛ تضمین قیمت امروز بازار یا موجودی لحظه‌ای نیستند.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          به‌روزرسانی نتایج
        </Button>
      </div>
      <CurrentPriceSearchForm
        initialValues={filters}
        onSubmit={search.submit}
        onReset={search.reset}
        pending={search.navigating}
      />
      <section
        className="grid gap-4 rounded-xl border bg-card p-4"
        aria-label="نتایج جست‌وجوی قیمت جاری"
        aria-busy={query.isFetching || search.navigating}
      >
        {query.isPending ? (
          <div role="status" aria-label="در حال دریافت قیمت‌های جاری">
            <Skeleton className="h-64 w-full" />
            <p>در حال دریافت قیمت‌های جاری…</p>
          </div>
        ) : query.isError ? (
          <Alert variant="destructive" role="alert">
            <AlertDescription className="grid gap-3">
              <p>{query.error.message}</p>
              <Button type="button" variant="outline" onClick={() => void query.refetch()}>
                تلاش دوباره برای دریافت قیمت‌ها
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              آخرین دریافت:{" "}
              <time dateTime={query.data.retrievedAt}>
                {formatDateTime(query.data.retrievedAt)}
              </time>
              ؛ نتایج هر صفحه ممکن است با تأیید نسخه تازه تغییر کنند.
            </p>
            {query.isFetching && (
              <p role="status">در حال به‌روزرسانی؛ قیمت‌های زیر مربوط به دریافت قبلی‌اند.</p>
            )}
            {query.data.items.length ? (
              <CurrentPricesTable items={query.data.items} />
            ) : (
              <p role="status" className="py-10 text-center">
                {filters.offset > 0
                  ? "در این صفحه نتیجه‌ای وجود ندارد."
                  : "قیمت جاری مطابق این جست‌وجو پیدا نشد؛ فیلترها را پاک کنید یا ابتدا نسخه‌ای را تأیید کنید."}
              </p>
            )}
            <PaginationControls
              offset={filters.offset}
              limit={filters.limit}
              total={query.data.total}
              onOffsetChange={search.setOffset}
            >
              {formatPaginationRange(filters.offset, filters.limit, query.data.total)}
            </PaginationControls>
          </>
        )}
      </section>
    </main>
  );
}
