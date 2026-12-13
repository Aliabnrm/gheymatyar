"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useVersionItemSourceQuery } from "@/services/current-prices";
import { formatInteger, formatIrr } from "@/utils/format";

export function VersionItemSourcePanel({
  supplierId,
  versionId,
  itemId,
}: {
  supplierId: string;
  versionId: string;
  itemId: string | string[];
}) {
  const parsed = z.uuid().safeParse(itemId);
  if (!parsed.success)
    return (
      <Alert id="source-item" role="alert" variant="destructive">
        <AlertDescription>
          شناسه ردیف منبع معتبر نیست؛ لینک را دوباره از جست‌وجوی قیمت باز کنید.
        </AlertDescription>
      </Alert>
    );
  return <SourceDetails supplierId={supplierId} versionId={versionId} itemId={parsed.data} />;
}

function SourceDetails({
  supplierId,
  versionId,
  itemId,
}: {
  supplierId: string;
  versionId: string;
  itemId: string;
}) {
  const query = useVersionItemSourceQuery(supplierId, versionId, itemId);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (query.data || query.isError) section.current?.focus();
  }, [query.data, query.isError]);
  return (
    <section
      id="source-item"
      ref={section}
      tabIndex={-1}
      aria-labelledby="source-item-title"
      className="grid scroll-mt-6 gap-3 rounded-xl border bg-card p-5"
    >
      <h2 id="source-item-title" className="text-xl font-bold">
        ردیف منبع انتخاب‌شده
      </h2>
      {query.isPending ? (
        <p role="status">در حال دریافت ردیف منبع…</p>
      ) : query.isError ? (
        <Alert role="alert" variant="destructive">
          <AlertDescription>
            <p>{query.error.message}</p>
            <Button type="button" variant="outline" onClick={() => void query.refetch()}>
              تلاش دوباره برای ردیف منبع
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <p>
            <bdi>{query.data.productCodeRaw}</bdi> · {query.data.productNameRaw}
          </p>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt>قیمت ثبت‌شده در این نسخه</dt>
              <dd>{formatIrr(query.data.priceIrr)}</dd>
            </div>
            <div>
              <dt>واحد فروش</dt>
              <dd>{query.data.unit ?? "—"}</dd>
            </div>
            <div>
              <dt>تعداد بسته</dt>
              <dd>{query.data.packSize === null ? "—" : formatInteger(query.data.packSize)}</dd>
            </div>
            <div>
              <dt>نسخه</dt>
              <dd>{formatInteger(query.data.version.versionNumber)}</dd>
            </div>
            <div>
              <dt>فایل منبع</dt>
              <dd className="break-words">{query.data.source.filename}</dd>
            </div>
            <div>
              <dt>برگه</dt>
              <dd>{query.data.source.sheetName ?? "ثبت نشده"}</dd>
            </div>
            <div>
              <dt>شماره ردیف فایل</dt>
              <dd>{formatInteger(query.data.source.sourceRowNumber)}</dd>
            </div>
          </dl>
          <p className="text-xs text-muted-foreground">
            این ردیف از snapshot همین نسخه است؛ ممکن است دیگر قیمت جاری نباشد.
          </p>
          <Link
            className="text-primary underline"
            href={`/suppliers/${supplierId}/imports/${query.data.source.importId}`}
          >
            مشاهده اجرای ورود فایل منبع
          </Link>
        </>
      )}
    </section>
  );
}
