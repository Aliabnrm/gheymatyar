import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCurrentPricesQuery } from "@/services/current-prices/current-prices.hooks";
import {
  CurrentPricePageSchema,
  type CurrentPricePage,
} from "@/services/current-prices/current-prices.schema";
import { DEFAULT_CURRENT_PRICE_FILTERS } from "@/features/current-prices/model/current-price-search-params";
import { clearSessionCache } from "@/core/query/session-cache";
import { CURRENT_PRICE_API_PAGE } from "../../../fixtures/current-prices";

const mocks = vi.hoisted(() => ({ search: vi.fn() }));
vi.mock("@/services/current-prices/current-prices.api", () => ({
  searchCurrentPricesApi: mocks.search,
}));
beforeEach(() => {
  mocks.search.mockReset();
});

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(
    ({ q }) => useCurrentPricesQuery({ ...DEFAULT_CURRENT_PRICE_FILTERS, q }),
    { wrapper, initialProps: { q: "old" } },
  );
  return { client, ...hook };
}
describe("current price query lifecycle", () => {
  it("aborts the old request and cannot overwrite a newer search with its late response", async () => {
    let finish!: (page: CurrentPricePage) => void;
    const previous = new Promise<CurrentPricePage>((resolve) => {
      finish = resolve;
    });
    const page = CurrentPricePageSchema.parse(CURRENT_PRICE_API_PAGE);
    mocks.search.mockImplementation((filters) =>
      filters.q === "old" ? previous : Promise.resolve({ ...page, total: 2 }),
    );
    const { result, rerender } = setup();
    await waitFor(() => expect(mocks.search).toHaveBeenCalledOnce());
    const signal = mocks.search.mock.calls.at(0)?.[1] as AbortSignal;
    rerender({ q: "new" });
    await waitFor(() => expect(result.current.data?.total).toBe(2));
    expect(signal.aborted).toBe(true);
    await act(async () => {
      finish(page);
      await previous;
    });
    expect(result.current.data?.total).toBe(2);
  });
  it("does not refill the workspace cache when an expired session read finishes", async () => {
    let finish!: (page: CurrentPricePage) => void;
    const pending = new Promise<CurrentPricePage>((resolve) => {
      finish = resolve;
    });
    mocks.search.mockReturnValue(pending);
    const { client, unmount } = setup();
    await waitFor(() => expect(mocks.search).toHaveBeenCalledOnce());
    act(() => clearSessionCache(client));
    unmount();
    await act(async () => {
      finish(CurrentPricePageSchema.parse(CURRENT_PRICE_API_PAGE));
      await pending;
    });
    expect(client.getQueriesData({ queryKey: ["current-prices"] })).toEqual([]);
  });
});
