import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AVAILABILITY_LABELS } from "@/features/price-list-changes";
import type { CurrentPriceItem } from "@/services/current-prices";
import { formatDateTime, formatInteger, formatIrr } from "@/utils/format";
import { CurrentPriceSourceLinks } from "./current-price-source-links";

export function CurrentPricesTable({ items }: { items: CurrentPriceItem[] }) {
  return (
    <Table>
      <caption className="sr-only">قیمت جاری تأییدشده کالاها و منشأ هر قیمت</caption>
      <TableHeader>
        <TableRow>
          {[
            "کد کالا",
            "نام کالا",
            "تأمین‌کننده",
            "برند",
            "موجودی",
            "قیمت ریال",
            "واحد فروش",
            "تعداد بسته",
            "زمان تأیید",
            "منبع",
          ].map((title) => (
            <TableHead key={title} scope="col">
              {title}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.itemId}>
            <TableCell dir="ltr">{item.productCodeRaw}</TableCell>
            <TableCell className="max-w-72 whitespace-normal">{item.productNameRaw}</TableCell>
            <TableCell>{item.supplier.name}</TableCell>
            <TableCell>{item.brand ?? "—"}</TableCell>
            <TableCell>{AVAILABILITY_LABELS[item.availability]}</TableCell>
            <TableCell className="whitespace-nowrap">{formatIrr(item.priceIrr)}</TableCell>
            <TableCell>{item.unit ?? "—"}</TableCell>
            <TableCell>{item.packSize === null ? "—" : formatInteger(item.packSize)}</TableCell>
            <TableCell>
              {item.version.approvedAt === null ? (
                "—"
              ) : (
                <time dateTime={item.version.approvedAt}>
                  {formatDateTime(item.version.approvedAt)}
                </time>
              )}
            </TableCell>
            <TableCell>
              <CurrentPriceSourceLinks item={item} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
