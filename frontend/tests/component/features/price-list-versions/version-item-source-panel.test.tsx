import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { VersionItemSourcePanel } from "@/features/price-list-versions/components/version-item-source-panel";
import { VersionItemSourceSchema } from "@/services/current-prices/current-prices.schema";
import { CURRENT_PRICE_API_ITEM } from "../../../fixtures/current-prices";
const mocks = vi.hoisted(() => ({ source: vi.fn() }));
vi.mock("@/services/current-prices/current-prices.api", () => ({
  getVersionItemSourceApi: mocks.source,
}));
beforeEach(() => {
  mocks.source.mockReset();
});
function setup(itemId: string | string[] = CURRENT_PRICE_API_ITEM.item_id) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <VersionItemSourcePanel
        supplierId={CURRENT_PRICE_API_ITEM.supplier.id}
        versionId={CURRENT_PRICE_API_ITEM.version.id}
        itemId={itemId}
      />
    </QueryClientProvider>,
  );
}
it("looks up a deep row by UUID and displays escaped immutable provenance", async () => {
  mocks.source.mockResolvedValue(
    VersionItemSourceSchema.parse({
      ...CURRENT_PRICE_API_ITEM,
      product_name_raw: "<script>unsafe</script>",
    }),
  );
  const { container } = setup();
  expect(await screen.findByText(/<script>unsafe<\/script>/)).toBeVisible();
  expect(screen.getByText("۶۷")).toBeVisible();
  expect(screen.getByText("قیمت‌ها")).toBeVisible();
  expect(container.querySelector("script")).toBeNull();
  expect(screen.getByRole("link", { name: "مشاهده اجرای ورود فایل منبع" })).toHaveAttribute(
    "href",
    expect.stringContaining(CURRENT_PRICE_API_ITEM.source.import_id),
  );
});
it("rejects malformed or repeated IDs without fetching", () => {
  setup([CURRENT_PRICE_API_ITEM.item_id, CURRENT_PRICE_API_ITEM.item_id]);
  expect(screen.getByRole("alert")).toHaveTextContent("شناسه ردیف منبع معتبر نیست");
  expect(mocks.source).not.toHaveBeenCalled();
});
it("shows source failure without stale content and retries", async () => {
  mocks.source.mockRejectedValueOnce(new Error("ردیف پیدا نشد"));
  mocks.source.mockResolvedValue(VersionItemSourceSchema.parse(CURRENT_PRICE_API_ITEM));
  setup();
  expect(await screen.findByText("ردیف پیدا نشد")).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "تلاش دوباره برای ردیف منبع" }));
  expect(await screen.findByText("v1.xlsx")).toBeVisible();
});
