"use client";
import Link from "next/link";
import {
  ArrowLeft,
  Box,
  Check,
  Clock3,
  FileSpreadsheet,
  TriangleAlert,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useOverview } from "@/services/workspace/workspace.hooks";
import { useSuppliersQuery } from "@/services/suppliers";
import { formatDateTime, formatInteger } from "@/utils/format";
import { WorkspaceRecords } from "./workspace-records";
const metrics = [
  ["active_suppliers", "تأمین‌کنندگان فعال", Box, "/suppliers", "bg-accent text-primary"],
  [
    "total_imports",
    "اجراهای ورود لیست",
    FileSpreadsheet,
    "/price-lists",
    "bg-blue-50 text-blue-800",
  ],
  [
    "pending_versions",
    "در انتظار بررسی",
    Clock3,
    "/review-queue",
    "bg-[var(--pending-bg)] text-[var(--pending-ink)]",
  ],
  [
    "approved_versions",
    "نسخه‌های تأییدشده",
    Check,
    "/price-lists?view=approved",
    "bg-[var(--approved-bg)] text-[var(--approved-ink)]",
  ],
] as const;
export function OverviewPage() {
  const report = useOverview();
  const suppliers = useSuppliersQuery({ status: "active", limit: 4, offset: 0 });
  return (
    <main className="workspace-page grid gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>نمای کلی</h1>
          <p className="text-sm text-muted-foreground">
            وضعیت لیست‌های قیمت و تغییرات تأمین‌کنندگان
          </p>
        </div>
        <Button asChild>
          <Link href="/suppliers?intent=upload">
            <Upload />
            بارگذاری لیست قیمت
          </Link>
        </Button>
      </header>
      {report.isPending ? (
        <Skeleton className="h-52" role="status" aria-label="دریافت نمای کلی" />
      ) : report.isError ? (
        <Alert variant="destructive">
          <AlertDescription>
            {report.error.message}{" "}
            <Button onClick={() => report.refetch()} variant="outline">
              تلاش دوباره
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <TriangleAlert
              className="size-10 rounded-lg bg-[var(--pending-bg)] p-2 text-[var(--pending-ink)]"
              aria-hidden="true"
            />
            <div className="grow">
              <strong>
                {report.data.pending_versions
                  ? `${formatInteger(report.data.pending_versions)} نسخه نیاز به بررسی دارد`
                  : "نسخه‌ای در انتظار بررسی نیست"}
              </strong>
              <p className="text-sm text-muted-foreground">
                نسخه در انتظار بررسی هنوز مبنای قیمت جاری نیست.
              </p>
            </div>
            <Link href="/review-queue" className="font-semibold text-primary">
              مشاهده صف بررسی ←
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {metrics.map(([key, label, Icon, href, tone]) => (
              <Link
                className="rounded-xl border bg-card p-4 hover:border-primary"
                href={href}
                aria-label={`${formatInteger(report.data[key])} ${label}`}
                key={key}
              >
                <span className="flex items-center justify-between">
                  <Icon className={`size-9 rounded-lg p-2 ${tone}`} aria-hidden="true" />
                  <ArrowLeft size={16} aria-hidden="true" />
                </span>
                <strong className="mt-3 block text-[28px] leading-none tabular-nums">
                  {formatInteger(report.data[key])}
                </strong>
                <span className="mt-2 block text-sm text-muted-foreground">{label}</span>
              </Link>
            ))}
          </div>
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2.65fr)_minmax(240px,1fr)]">
            <section className="workspace-panel">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
                <div>
                  <h2 className="text-lg font-bold">نسخه‌های در انتظار بررسی</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    آخرین نسخه‌های آماده تصمیم مالک
                  </p>
                </div>
                <Link
                  className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary"
                  href="/review-queue"
                >
                  همه نسخه‌های صف <ArrowLeft size={15} />
                </Link>
              </div>
              <WorkspaceRecords
                rows={report.data.queue}
                empty="نسخه‌ای برای بررسی موجود نیست."
                action="بررسی نسخه"
              />
            </section>
            <section className="workspace-panel">
              <h2>آخرین ورود فایل‌ها</h2>
              {report.data.recent.length ? (
                <ul className="divide-y px-4">
                  {report.data.recent.map((row) => (
                    <li key={row.import_id}>
                      <Link
                        className="flex items-center gap-3 py-3"
                        href={`/suppliers/${row.supplier_id}/imports/${row.import_id}`}
                      >
                        <FileSpreadsheet className="size-8 shrink-0 rounded-full bg-secondary p-1.5" />
                        <span className="min-w-0">
                          <strong className="block truncate">{row.supplier_name}</strong>
                          <bdi className="block truncate text-xs">{row.filename}</bdi>
                          <small>{formatDateTime(row.imported_at)}</small>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="p-4">هنوز فایلی وارد نشده است.</p>
              )}
            </section>
          </div>
        </>
      )}
      <section className="workspace-panel">
        <h2>
          <Link href="/suppliers">تأمین‌کنندگان فعال</Link>
        </h2>
        {suppliers.isPending ? (
          <Skeleton className="m-4 h-10" role="status" aria-label="دریافت تأمین‌کنندگان" />
        ) : suppliers.isError ? (
          <Alert variant="destructive">
            {suppliers.error.message}{" "}
            <Button variant="link" onClick={() => suppliers.refetch()}>
              تلاش دوباره
            </Button>
          </Alert>
        ) : suppliers.data.items.length ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-4">
            {suppliers.data.items.map((s) => (
              <Link
                key={s.id}
                href={`/suppliers/${s.id}`}
                className="p-5 font-semibold hover:text-primary"
              >
                {s.name}
              </Link>
            ))}
          </div>
        ) : (
          <p className="p-5">تأمین‌کننده فعالی ثبت نشده است.</p>
        )}
      </section>
    </main>
  );
}
