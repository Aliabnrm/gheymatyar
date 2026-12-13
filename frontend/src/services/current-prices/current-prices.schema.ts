import { z } from "zod";
import { AvailabilitySchema } from "@/services/price-list-shared/price-list-change.schema";

export const CurrentPriceFormSchema = z
  .object({
    q: z.string().trim().max(120, "جست‌وجو حداکثر ۱۲۰ نویسه است."),
    supplierId: z.union([z.uuid("تأمین‌کننده معتبر نیست."), z.literal("")]),
    brand: z.string().max(255, "نام برند بیش از حد طولانی است."),
    availability: z.union([AvailabilitySchema, z.literal("")]),
  })
  .strict();

export const CurrentPriceFiltersSchema = CurrentPriceFormSchema.extend({
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().nonnegative().default(0),
});
export const EMPTY_CURRENT_PRICE_FORM = {
  q: "",
  supplierId: "",
  brand: "",
  availability: "",
} as const;

const VersionSchema = z
  .object({
    id: z.uuid(),
    version_number: z.number().int().positive(),
    created_at: z.iso.datetime({ offset: true }),
    approved_at: z.iso.datetime({ offset: true }).nullable(),
  })
  .strict()
  .transform(({ version_number, created_at, approved_at, ...value }) => ({
    ...value,
    versionNumber: version_number,
    createdAt: created_at,
    approvedAt: approved_at,
  }));

export const VersionItemSourceSchema = z
  .object({
    item_id: z.uuid(),
    supplier: z.object({ id: z.uuid(), name: z.string() }).strict(),
    product_code_raw: z.string(),
    product_name_raw: z.string(),
    brand: z.string().nullable(),
    availability: AvailabilitySchema,
    price_irr: z.number().int().positive(),
    unit: z.string().nullable(),
    pack_size: z.number().int().positive().nullable(),
    version: VersionSchema,
    source: z
      .object({
        import_id: z.uuid(),
        source_row_number: z.number().int().positive(),
        filename: z.string(),
        sheet_name: z.string().nullable(),
      })
      .strict()
      .transform(({ import_id, source_row_number, sheet_name, ...source }) => ({
        ...source,
        importId: import_id,
        sourceRowNumber: source_row_number,
        sheetName: sheet_name,
      })),
  })
  .strict()
  .transform(({ item_id, product_code_raw, product_name_raw, price_irr, pack_size, ...item }) => ({
    ...item,
    itemId: item_id,
    productCodeRaw: product_code_raw,
    productNameRaw: product_name_raw,
    priceIrr: price_irr,
    packSize: pack_size,
  }));

export const CurrentPriceItemSchema = VersionItemSourceSchema.refine(
  (item) => item.version.approvedAt !== null,
  "نسخه جاری باید زمان تأیید داشته باشد.",
);
const PageFields = {
  total: z.number().int().nonnegative(),
  limit: z.number().int().min(1).max(100),
  offset: z.number().int().nonnegative(),
};
export const CurrentPricePageSchema = z
  .object({
    ...PageFields,
    items: z.array(CurrentPriceItemSchema),
    retrieved_at: z.iso.datetime({ offset: true }),
  })
  .strict()
  .transform(({ retrieved_at, ...page }) => ({ ...page, retrievedAt: retrieved_at }));
export const CurrentPriceBrandPageSchema = z
  .object({ ...PageFields, items: z.array(z.string().min(1)) })
  .strict();

export type CurrentPriceForm = z.infer<typeof CurrentPriceFormSchema>;
export type CurrentPriceFilters = z.output<typeof CurrentPriceFiltersSchema>;
export type CurrentPricePage = z.output<typeof CurrentPricePageSchema>;
export type CurrentPriceItem = z.output<typeof CurrentPriceItemSchema>;
export type VersionItemSource = z.output<typeof VersionItemSourceSchema>;
export type CurrentPriceBrandPage = z.output<typeof CurrentPriceBrandPageSchema>;
