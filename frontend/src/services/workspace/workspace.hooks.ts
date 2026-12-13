"use client";
import { useQuery } from "@tanstack/react-query";
import { getOverview, getRecords } from "./workspace.api";
import type { WorkspaceView } from "./workspace.schema";
export function useOverview() {
  return useQuery({
    queryKey: ["workspace", "overview"],
    queryFn: ({ signal }) => getOverview(signal),
    staleTime: 0,
  });
}
export function useWorkspaceRecords(view: WorkspaceView, offset: number, limit: number) {
  return useQuery({
    queryKey: ["workspace", "records", view, offset, limit],
    queryFn: ({ signal }) => getRecords(view, offset, limit, signal),
    staleTime: 0,
  });
}
