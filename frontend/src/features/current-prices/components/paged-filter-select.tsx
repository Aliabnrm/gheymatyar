import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatInteger } from "@/utils/format";

export const filterSelectClass =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50";

export function PagedFilterSelect({
  label,
  value,
  onChange,
  options,
  search,
  onSearch,
  offset,
  total,
  onOffset,
  pending,
  error,
  retry,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  search: string;
  onSearch: (value: string) => void;
  offset: number;
  total: number;
  onOffset: (value: number) => void;
  pending: boolean;
  error: Error | null;
  retry: () => void;
}) {
  const id = useId();
  return (
    <fieldset className="grid min-w-0 content-start gap-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <label className="sr-only" htmlFor={`${id}-search`}>
        جست‌وجوی گزینه‌های {label}
      </label>
      <Input
        id={`${id}-search`}
        type="search"
        maxLength={120}
        value={search}
        placeholder={`جست‌وجوی ${label}`}
        onChange={(event) => onSearch(event.target.value)}
      />
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className={filterSelectClass}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">همه</option>
        {value && !options.some((option) => option.value === value) && (
          <option value={value}>{label === "برند" ? value : "تأمین‌کننده انتخاب‌شده"}</option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {pending && (
        <p className="text-xs text-muted-foreground" role="status">
          در حال دریافت گزینه‌های {label}…
        </p>
      )}
      {error && (
        <div role="alert" className="text-sm text-destructive">
          <p>{error.message}</p>
          <Button type="button" variant="outline" size="sm" onClick={retry}>
            تلاش دوباره برای گزینه‌های {label}
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {(offset > 0 || total > 20) && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={offset === 0 || pending}
            onClick={() => onOffset(Math.max(0, offset - 20))}
          >
            گزینه‌های قبلی {label}
          </Button>
        )}
        <span>{formatInteger(total)} گزینه</span>
        {(offset > 0 || total > 20) && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={offset + 20 >= total || pending}
            onClick={() => onOffset(offset + 20)}
          >
            گزینه‌های بعدی {label}
          </Button>
        )}
      </div>
    </fieldset>
  );
}
