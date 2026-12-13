import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CurrentPricesPage } from "@/features/current-prices/components/current-prices-page";
import { CurrentPricePageSchema } from "@/services/current-prices/current-prices.schema";
import { ApiRequestError } from "@/core/api/api-error";
import { CURRENT_PRICE_API_ITEM, CURRENT_PRICE_API_PAGE } from "../../../fixtures/current-prices";

const mocks = vi.hoisted(() => ({
  search: vi.fn(),
  brands: vi.fn(),
  suppliers: vi.fn(),
  push: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/services/current-prices/current-prices.api", () => ({
  searchCurrentPricesApi: mocks.search,
  listCurrentPriceBrandsApi: mocks.brands,
}));
vi.mock("@/services/suppliers/suppliers.api", () => ({ listSuppliersApi: mocks.suppliers }));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.search.mockResolvedValue(CurrentPricePageSchema.parse(CURRENT_PRICE_API_PAGE));
  mocks.brands.mockResolvedValue({ items: [], total: 0, limit: 20, offset: 0 });
  mocks.suppliers.mockResolvedValue({ items: [], total: 0, limit: 20, offset: 0 });
});
function setup(searchParams: Record<string, string> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0, gcTime: 0 } } });
  const view = render(
    <QueryClientProvider client={client}>
      <CurrentPricesPage searchParams={searchParams} />
    </QueryClientProvider>,
  );
  return { ...view, client };
}
describe("current prices page", () => {
  it("shows rial price, distinct pack/unit, provenance, and a direct source link", async () => {
    setup();
    expect(await screen.findByText("سوکت شبکه")).toBeVisible();
    expect(screen.getByText("0001")).toBeVisible();
    expect(screen.getByText("۱۰۰٬۰۰۰ ریال")).toBeVisible();
    expect(screen.getByRole("link", { name: "ردیف منبع ۶۷" })).toHaveAttribute(
      "href",
      expect.stringContaining(`item_id=${CURRENT_PRICE_API_ITEM.item_id}#source-item`),
    );
    expect(screen.getByRole("columnheader", { name: "تعداد بسته" })).toBeVisible();
  });
  it("submits validated filters into URL and resets pagination", async () => {
    setup({ offset: "50", q: "سوکت" });
    await screen.findByText("سوکت شبکه");
    const user = userEvent.setup();
    const input = screen.getByRole("searchbox", { name: "کد یا نام کالا" });
    await user.clear(input);
    await user.type(input, "۰۰۰۱{Enter}");
    expect(mocks.push).toHaveBeenCalled();
    const next = new URL(mocks.push.mock.calls.at(-1)![0], "http://localhost");
    expect(next.searchParams.get("q")).toBe("۰۰۰۱");
    expect(next.searchParams.get("offset")).toBe("0");
    await user.click(screen.getByRole("button", { name: "پاک‌کردن فیلترها" }));
    expect(
      new URL(mocks.push.mock.calls.at(-1)![0], "http://localhost").searchParams.has("q"),
    ).toBe(false);
  });
  it("shows loading and empty pages with a previous-page action", async () => {
    mocks.search.mockImplementationOnce(() => new Promise(() => {}));
    const first = setup();
    expect(screen.getByRole("status", { name: "در حال دریافت قیمت‌های جاری" })).toBeVisible();
    first.unmount();
    mocks.search.mockResolvedValue({
      ...CurrentPricePageSchema.parse(CURRENT_PRICE_API_PAGE),
      items: [],
      total: 1,
      offset: 50,
    });
    setup({ offset: "50" });
    expect(await screen.findByText("در این صفحه نتیجه‌ای وجود ندارد.")).toBeVisible();
    expect(screen.getByRole("button", { name: "صفحه قبل" })).toBeEnabled();
  });
  it("hides cached results after refetch failure and supports retry", async () => {
    const { client } = setup();
    await screen.findByText("سوکت شبکه");
    mocks.search.mockRejectedValue(
      new ApiRequestError("دریافت ممکن نشد", { code: "SERVER_ERROR", status: 503 }),
    );
    await client.invalidateQueries({ queryKey: ["current-prices", "search"] });
    expect(await screen.findByText("دریافت ممکن نشد")).toBeVisible();
    expect(screen.queryByText("سوکت شبکه")).not.toBeInTheDocument();
    mocks.search.mockResolvedValue(CurrentPricePageSchema.parse(CURRENT_PRICE_API_PAGE));
    await userEvent.click(screen.getByRole("button", { name: "تلاش دوباره برای دریافت قیمت‌ها" }));
    await waitFor(() => expect(screen.getByText("سوکت شبکه")).toBeVisible());
  });
  it("rejects invalid URL before making a request", () => {
    setup({ supplier_id: "invalid" });
    expect(screen.getByRole("alert")).toHaveTextContent("پارامترهای جست‌وجو معتبر نیستند");
    expect(mocks.search).not.toHaveBeenCalled();
  });
  it("makes later supplier and brand option pages selectable", async () => {
    const supplier = { id: CURRENT_PRICE_API_ITEM.supplier.id, name: "تأمین‌کننده صفحه دوم" };
    mocks.suppliers.mockImplementation(async (filters) => ({
      items: filters.offset === 20 ? [supplier] : [],
      total: 21,
      limit: 20,
      offset: filters.offset,
    }));
    mocks.brands.mockImplementation(async (_supplier, _q, offset) => ({
      items: offset === 20 ? ["BRAND-21"] : [],
      total: 21,
      limit: 20,
      offset,
    }));
    setup();
    await screen.findByText("سوکت شبکه");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "گزینه‌های بعدی تأمین‌کننده" }));
    await screen.findByRole("option", { name: supplier.name });
    await user.selectOptions(screen.getByRole("combobox", { name: "تأمین‌کننده" }), supplier.id);
    await user.click(screen.getByRole("button", { name: "گزینه‌های بعدی برند" }));
    await screen.findByRole("option", { name: "BRAND-21" });
    await user.selectOptions(screen.getByRole("combobox", { name: "برند" }), "BRAND-21");
    await user.click(screen.getByRole("button", { name: "جست‌وجو" }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    const url = new URL(mocks.push.mock.calls.at(-1)![0], "http://localhost");
    expect(url.searchParams.get("supplier_id")).toBe(supplier.id);
    expect(url.searchParams.get("brand")).toBe("BRAND-21");
  });
});
