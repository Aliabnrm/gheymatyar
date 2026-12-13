"use client";

import { Input } from "@/components/ui/input";
import { CreateSupplierForm } from "./create-supplier-form";
import { Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { PaginationControls } from "@/components/shared/pagination-controls";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentAccountQuery } from "@/services/auth";
import { useSuppliersQuery, type SupplierStatusFilter } from "@/services/suppliers";

import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { formatDateTime, formatPaginationRange } from "@/utils/format";
import { SupplierPageHeader } from "./supplier-page-header";
import { SupplierStatusBadge } from "./supplier-status-badge";

const STATUS_LABELS: Record<SupplierStatusFilter, string> = {
  active: "فعال",
  inactive: "غیرفعال",
  all: "همه",
};

export function SuppliersListPage({ upload = false }: { upload?: boolean } = {}) {
  const [status, setStatus] = useState<SupplierStatusFilter>("active");
  const [offset, setOffset] = useState(0);
  const [creating, setCreating] = useState(false);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const limit = 20;
  const account = useCurrentAccountQuery();
  const suppliers = useSuppliersQuery({ status, limit, offset, q: query });
  const isOwner = account.data?.membership.role === "OWNER";

  function changeStatus(next: SupplierStatusFilter): void {
    setStatus(next);
    setOffset(0);
  }

  return (
    <main className="workspace-page grid gap-5">
      <SupplierPageHeader
        title={upload ? "انتخاب تأمین‌کننده برای بارگذاری" : "تأمین‌کنندگان"}
        description={
          upload
            ? "از ردیف تأمین‌کننده فعال، بارگذاری فایل را انتخاب کنید."
            : "فهرست تأمین‌کنندگان و تاریخچه لیست‌های قیمت سازمان"
        }
        action={
          isOwner ? (
            <Button type="button" aria-haspopup="dialog" onClick={() => setCreating(true)}>
              <Plus aria-hidden="true" /> افزودن تأمین‌کننده
            </Button>
          ) : undefined
        }
      />

      {creating && isOwner && <CreateSupplierForm onClose={() => setCreating(false)} />}
      <form
        className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(input.trim());
          setOffset(0);
        }}
      >
        <Input
          type="search"
          aria-label="جست‌وجوی تأمین‌کننده"
          placeholder="نام تأمین‌کننده…"
          maxLength={120}
          className="sm:w-72"
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            if (!event.target.value) {
              setQuery("");
              setOffset(0);
            }
          }}
        />
        <select
          aria-label="فیلتر وضعیت"
          className="min-h-11 rounded-lg border bg-card px-3 text-sm"
          value={status}
          onChange={(event) => changeStatus(event.target.value as SupplierStatusFilter)}
        >
          {(Object.keys(STATUS_LABELS) as SupplierStatusFilter[]).map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline">
          جست‌وجو
        </Button>
      </form>

      {suppliers.isPending ? (
        <div className="grid gap-3" role="status" aria-label="در حال دریافت تأمین‌کنندگان">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : null}

      {suppliers.isError ? (
        <Alert role="alert" variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{suppliers.error.message}</span>
            <Button type="button" size="sm" variant="outline" onClick={() => suppliers.refetch()}>
              <RefreshCw aria-hidden="true" /> تلاش دوباره
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {suppliers.data?.items.length === 0 ? (
        <Card>
          <CardContent className="grid justify-items-center gap-3 py-12 text-center">
            <h2 className="font-semibold">
              {query
                ? "تأمین‌کننده‌ای با این نام پیدا نشد."
                : "تأمین‌کننده‌ای در این وضعیت وجود ندارد."}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isOwner
                ? "برای شروع، اولین تأمین‌کننده سازمان را ثبت کنید."
                : "مالک سازمان می‌تواند تأمین‌کننده جدید ثبت کند."}
            </p>
            {isOwner ? (
              <Button asChild variant="outline">
                <Link href="/suppliers/new">ثبت تأمین‌کننده</Link>
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {suppliers.data ? (
        <div className="grid gap-3">
          {suppliers.data.items.length > 0 && (
            <section className="workspace-panel">
              <h2>فهرست تأمین‌کنندگان</h2>
              <Table>
                <caption className="sr-only">وضعیت و عملیات تأمین‌کنندگان</caption>
                <TableHeader>
                  <TableRow>
                    {["نام تأمین‌کننده", "وضعیت", "زمان ثبت", "عملیات"].map((label) => (
                      <TableHead scope="col" key={label}>
                        {label}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suppliers.data.items.map((supplier) => (
                    <TableRow key={supplier.id}>
                      <TableCell>
                        <Link
                          className="font-bold text-primary hover:underline"
                          href={`/suppliers/${supplier.id}`}
                        >
                          {supplier.name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <SupplierStatusBadge isActive={supplier.isActive} />
                      </TableCell>
                      <TableCell>{formatDateTime(supplier.createdAt)}</TableCell>
                      <TableCell>
                        {supplier.isActive ? (
                          <Link
                            className="font-semibold text-primary"
                            href={`/suppliers/${supplier.id}/imports/new`}
                          >
                            بارگذاری فایل
                          </Link>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
          )}
          <PaginationControls
            offset={offset}
            limit={limit}
            total={suppliers.data.total}
            onOffsetChange={setOffset}
          >
            {formatPaginationRange(offset, limit, suppliers.data.total)}
          </PaginationControls>
        </div>
      ) : null}
    </main>
  );
}
