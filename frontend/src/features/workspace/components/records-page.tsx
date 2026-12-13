"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { useWorkspaceRecords } from "@/services/workspace/workspace.hooks";
import type { WorkspaceView } from "@/services/workspace/workspace.schema";
import { formatPaginationRange } from "@/utils/format";
import { WorkspaceRecords } from "./workspace-records";
const filters = [
  ["all", "همه"],
  ["draft", "پیش‌نویس فایل"],
  ["failed", "استخراج ناموفق"],
  ["approved", "تأییدشده"],
  ["rejected", "ردشده"],
] as const;
export function RecordsPage({ view }: { view: WorkspaceView }) {
  const [offset, setOffset] = useState(0);
  const limit = 20;
  const records = useWorkspaceRecords(view, offset, limit);
  const queue = view === "queue";
  return (
    <main className="workspace-page grid gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1>{queue ? "صف بررسی نسخه‌ها" : "لیست‌های قیمت"}</h1>
        {!queue && (
          <Button asChild>
            <Link href="/suppliers?intent=upload">بارگذاری لیست قیمت</Link>
          </Button>
        )}
      </header>
      <section className="workspace-panel">
        <h2>{queue ? "نسخه‌های آماده تصمیم مالک" : "تاریخچه ورود و بررسی"}</h2>
        {!queue && (
          <nav aria-label="فیلتر تاریخچه" className="flex flex-wrap gap-2 p-4">
            {filters.map(([id, label]) => (
              <Button asChild key={id} size="sm" variant={id === view ? "secondary" : "outline"}>
                <Link
                  aria-current={id === view ? "page" : undefined}
                  href={id === "all" ? "/price-lists" : `/price-lists?view=${id}`}
                >
                  {label}
                </Link>
              </Button>
            ))}
          </nav>
        )}
        {records.isPending ? (
          <Skeleton role="status" aria-label="دریافت سوابق" className="m-4 h-28" />
        ) : records.isError ? (
          <Alert variant="destructive">
            {records.error.message}
            <Button variant="link" onClick={() => records.refetch()}>
              تلاش دوباره
            </Button>
          </Alert>
        ) : (
          <>
            <WorkspaceRecords
              rows={records.data.items}
              empty={queue ? "نسخه‌ای در انتظار بررسی نیست." : "رکوردی در این صفحه وجود ندارد."}
              action={queue ? "بررسی نسخه" : "مشاهده"}
            />
            <div className="border-t p-4">
              <PaginationControls
                limit={limit}
                offset={offset}
                total={records.data.total}
                onOffsetChange={setOffset}
              >
                {formatPaginationRange(offset, limit, records.data.total)}
              </PaginationControls>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
