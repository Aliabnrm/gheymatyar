import { apiRequest } from "@/core/api/api-client";
import { overviewSchema, recordsSchema, type WorkspaceView } from "./workspace.schema";
export function getOverview(signal: AbortSignal) {
  return apiRequest({ path: "/api/v1/workspace/overview", signal, responseSchema: overviewSchema });
}
export function getRecords(
  view: WorkspaceView,
  offset: number,
  limit: number,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({ view, offset: String(offset), limit: String(limit) });
  return apiRequest({
    path: `/api/v1/workspace/records?${params}`,
    signal,
    responseSchema: recordsSchema,
  });
}
