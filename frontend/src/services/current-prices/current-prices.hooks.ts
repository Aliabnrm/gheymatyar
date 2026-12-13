"use client";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ApiRequestError } from "@/core/api/api-error";
import {
  getVersionItemSourceApi,
  listCurrentPriceBrandsApi,
  searchCurrentPricesApi,
} from "./current-prices.api";
import { currentPriceKeys } from "./current-prices.keys";
import type { CurrentPriceFilters } from "./current-prices.schema";

const retry = (count: number, error: Error) =>
  error instanceof ApiRequestError && error.status >= 500 && count < 1;

export function useCurrentPricesQuery(filters: CurrentPriceFilters) {
  return useQuery({
    queryKey: currentPriceKeys.search(filters),
    queryFn: ({ signal }) => searchCurrentPricesApi(filters, signal),
    staleTime: 0,
    retry,
  });
}
export function useCurrentPriceBrandsQuery(supplierId: string, q: string, offset: number) {
  return useQuery({
    queryKey: currentPriceKeys.brands(supplierId, q, offset),
    queryFn: ({ signal }) => listCurrentPriceBrandsApi(supplierId, q, offset, signal),
    staleTime: 0,
    retry,
  });
}
export function useVersionItemSourceQuery(supplierId: string, versionId: string, itemId: string) {
  return useQuery({
    queryKey: currentPriceKeys.source(supplierId, versionId, itemId),
    queryFn: ({ signal }) => getVersionItemSourceApi(supplierId, versionId, itemId, signal),
    enabled: z.uuid().safeParse(itemId).success,
    retry,
  });
}
