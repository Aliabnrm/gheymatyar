"use client";
import { useState } from "react";

export function useFilterOptionSearch() {
  const [page, setPage] = useState({ q: "", offset: 0 });
  return {
    ...page,
    setSearch: (q: string) => setPage({ q, offset: 0 }),
    setOffset: (offset: number) => setPage((previous) => ({ ...previous, offset })),
  };
}
