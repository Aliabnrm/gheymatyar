import { describe, expect, it, vi, beforeEach } from "vitest";
import { z } from "zod";
import {
  searchCurrentPricesApi,
  getVersionItemSourceApi,
  listCurrentPriceBrandsApi,
} from "@/services/current-prices/current-prices.api";
import {
  CurrentPriceItemSchema,
  CurrentPricePageSchema,
  VersionItemSourceSchema,
} from "@/services/current-prices/current-prices.schema";
import { currentPriceKeys } from "@/services/current-prices/current-prices.keys";
import {
  DEFAULT_CURRENT_PRICE_FILTERS,
  currentPricesHref,
  parseCurrentPriceSearchParams,
} from "@/features/current-prices/model/current-price-search-params";
import { CURRENT_PRICE_API_ITEM, CURRENT_PRICE_API_PAGE } from "../../../fixtures/current-prices";

const mocks = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/core/api/api-client", () => ({ apiRequest: mocks.request }));
beforeEach(() => {
  mocks.request.mockReset();
});

describe("current price contract and URL", () => {
  it("rejects unapproved current data and unsafe amounts but allows historical sources", () => {
    expect(CurrentPricePageSchema.parse(CURRENT_PRICE_API_PAGE).items[0]?.productCodeRaw).toBe(
      "0001",
    );
    const unapproved = {
      ...CURRENT_PRICE_API_ITEM,
      version: { ...CURRENT_PRICE_API_ITEM.version, approved_at: null },
    };
    expect(CurrentPriceItemSchema.safeParse(unapproved).success).toBe(false);
    expect(VersionItemSourceSchema.safeParse(unapproved).success).toBe(true);
    expect(
      CurrentPriceItemSchema.safeParse({ ...CURRENT_PRICE_API_ITEM, price_irr: 0 }).success,
    ).toBe(false);
    expect(
      CurrentPriceItemSchema.safeParse({
        ...CURRENT_PRICE_API_ITEM,
        price_irr: Number.MAX_SAFE_INTEGER + 1,
      }).success,
    ).toBe(false);
  });
  it("round-trips URL filters and rejects malformed, repeated, or out-of-range fields", () => {
    const filters = { ...DEFAULT_CURRENT_PRICE_FILTERS, q: "۰۰۰۱ & %_", brand: "NET+", offset: 50 };
    const url = new URL(currentPricesHref(filters), "http://localhost");
    expect(parseCurrentPriceSearchParams(Object.fromEntries(url.searchParams)).data).toEqual(
      filters,
    );
    for (const params of [
      { limit: "101" },
      { offset: "-1" },
      { offset: "1e3" },
      { q: ["a", "b"] },
      { supplier_id: "bad" },
    ]) {
      expect(parseCurrentPriceSearchParams(params).success).toBe(false);
    }
  });
  it("encodes filters, preserves AbortSignal, and makes all calls read-only", async () => {
    const signal = new AbortController().signal;
    await searchCurrentPricesApi(
      { ...DEFAULT_CURRENT_PRICE_FILTERS, q: "کابل & ۰۰۱", brand: "NET+" },
      signal,
    );
    const request = mocks.request.mock.calls.at(0)?.[0];
    const query = new URL(request.path, "http://localhost").searchParams;
    expect(query.get("q")).toBe("کابل & ۰۰۱");
    expect(query.get("brand")).toBe("NET+");
    expect(request.signal).toBe(signal);
    expect(request.method).toBeUndefined();
    expect(request.includeCsrfToken).toBeUndefined();
    await listCurrentPriceBrandsApi("", "net", 20, signal);
    expect(mocks.request.mock.calls.at(1)?.[0].path).toContain("/brands?");
    await getVersionItemSourceApi(
      CURRENT_PRICE_API_ITEM.supplier.id,
      CURRENT_PRICE_API_ITEM.version.id,
      CURRENT_PRICE_API_ITEM.item_id,
      signal,
    );
    expect(mocks.request.mock.calls.at(2)?.[0].path).toContain(
      `/items/${CURRENT_PRICE_API_ITEM.item_id}`,
    );
    expect(currentPriceKeys.search(DEFAULT_CURRENT_PRICE_FILTERS)).not.toEqual(
      currentPriceKeys.search({ ...DEFAULT_CURRENT_PRICE_FILTERS, offset: 50 }),
    );
    expect(CurrentPricePageSchema).toBeInstanceOf(z.ZodType);
  });
});
