import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { ApprovalStatusBadge } from "@/features/price-list-versions";
import { ImportStatusBadge } from "@/features/price-list-imports/components/import-status-badge";
import type { WorkspaceRecord } from "@/services/workspace/workspace.schema";
import { formatDateTime, formatInteger } from "@/utils/format";
export function recordHref(row: WorkspaceRecord) {
  const base = `/suppliers/${row.supplier_id}`;
  return row.version_id
    ? `${base}/price-list-versions/${row.version_id}`
    : `${base}/imports/${row.import_id}`;
}
export function WorkspaceRecords({
  rows,
  empty,
  action = "مشاهده",
}: {
  rows: WorkspaceRecord[];
  empty: string;
  action?: string;
}) {
  if (!rows.length) return <p className="p-6 text-sm text-muted-foreground">{empty}</p>;
  return (
    <Table>
      <caption className="sr-only">فایل، وضعیت و منبع هر رکورد</caption>
      <TableHeader>
        <TableRow>
          {["تأمین‌کننده / فایل", "تاریخ بارگذاری", "ردیف‌ها", "وضعیت", "عملیات"].map((title) => (
            <TableHead scope="col" key={title}>
              {title}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.import_id}>
            <TableCell>
              <div className="flex items-center gap-3">
                <FileSpreadsheet
                  aria-hidden="true"
                  className="size-9 shrink-0 rounded-lg bg-secondary p-2 text-muted-foreground"
                />
                <span>
                  <b className="block">{row.supplier_name}</b>
                  <bdi className="text-muted-foreground">{row.filename}</bdi>
                </span>
              </div>
            </TableCell>
            <TableCell>{formatDateTime(row.imported_at)}</TableCell>
            <TableCell>{formatInteger(row.row_count)}</TableCell>
            <TableCell>
              {row.review_status ? (
                <ApprovalStatusBadge status={row.review_status} />
              ) : (
                <ImportStatusBadge status={row.import_status} />
              )}
            </TableCell>
            <TableCell>
              <Link className="font-semibold text-primary hover:underline" href={recordHref(row)}>
                {action}
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
