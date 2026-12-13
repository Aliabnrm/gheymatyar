"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ControlledInputField } from "@/components/shared/forms/controlled-input-field";
import { Button } from "@/components/ui/button";
import { AVAILABILITY_LABELS } from "@/features/price-list-changes";
import { CurrentPriceFormSchema, type CurrentPriceForm } from "@/services/current-prices";
import {
  CurrentPriceBrandFilter,
  CurrentPriceSupplierFilter,
} from "./current-price-filter-options";
import { filterSelectClass } from "./paged-filter-select";

export function CurrentPriceSearchForm({
  initialValues,
  onSubmit,
  onReset,
  pending,
}: {
  initialValues: CurrentPriceForm;
  onSubmit: (values: CurrentPriceForm) => void;
  onReset: () => void;
  pending: boolean;
}) {
  const form = useForm<CurrentPriceForm>({
    resolver: zodResolver(CurrentPriceFormSchema),
    defaultValues: {
      q: initialValues.q,
      supplierId: initialValues.supplierId,
      brand: initialValues.brand,
      availability: initialValues.availability,
    },
  });
  const supplierId = useWatch({ control: form.control, name: "supplierId" });
  return (
    <form
      className="grid gap-5 rounded-xl border bg-card p-5"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
      aria-label="جست‌وجوی قیمت جاری"
    >
      <ControlledInputField
        control={form.control}
        name="q"
        label="کد یا نام کالا"
        type="search"
        maxLength={120}
        description="ارقام فارسی و عربی پذیرفته می‌شوند؛ قیمت‌ها فقط از نسخه جاری تأییدشده هستند."
      />
      <div className="grid gap-5 md:grid-cols-3">
        <Controller
          name="supplierId"
          control={form.control}
          render={({ field }) => (
            <CurrentPriceSupplierFilter value={field.value} onChange={field.onChange} />
          )}
        />
        <Controller
          name="brand"
          control={form.control}
          render={({ field, fieldState }) => (
            <div className="grid content-start gap-2">
              <CurrentPriceBrandFilter
                key={supplierId}
                supplierId={supplierId}
                value={field.value}
                onChange={field.onChange}
              />
              {fieldState.error && (
                <p role="alert" className="text-sm text-destructive">
                  {fieldState.error.message}
                </p>
              )}
            </div>
          )}
        />
        <Controller
          name="availability"
          control={form.control}
          render={({ field }) => (
            <label className="grid content-start gap-2 text-sm font-medium">
              موجودی
              <select {...field} className={filterSelectClass}>
                <option value="">همه وضعیت‌ها</option>
                {Object.entries(AVAILABILITY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          جست‌وجو
        </Button>
        <Button type="button" variant="outline" onClick={onReset} disabled={pending}>
          پاک‌کردن فیلترها
        </Button>
      </div>
    </form>
  );
}
