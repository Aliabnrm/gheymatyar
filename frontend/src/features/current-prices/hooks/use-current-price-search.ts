"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  useCurrentPricesQuery,
  type CurrentPriceFilters,
  type CurrentPriceForm,
} from "@/services/current-prices";
import {
  currentPricesHref,
  DEFAULT_CURRENT_PRICE_FILTERS,
} from "../model/current-price-search-params";

export function useCurrentPriceSearch(filters: CurrentPriceFilters) {
  const router = useRouter();
  const [navigating, startTransition] = useTransition();
  const query = useCurrentPricesQuery(filters);
  const navigate = (next: CurrentPriceFilters) =>
    startTransition(() => {
      router.push(currentPricesHref(next), { scroll: false });
    });
  return {
    query,
    navigating,
    submit: (input: CurrentPriceForm) => navigate({ ...input, limit: filters.limit, offset: 0 }),
    setOffset: (offset: number) => navigate({ ...filters, offset }),
    reset: () => navigate(DEFAULT_CURRENT_PRICE_FILTERS),
  };
}
