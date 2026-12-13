import { z } from "zod";
import { ReviewStatusSchema } from "@/services/price-list-versions/price-list-version.schema";
const count = z.number().int().nonnegative();
export const workspaceViews = ["all", "queue", "approved", "rejected", "failed", "draft"] as const;
export type WorkspaceView = (typeof workspaceViews)[number];
const record = z.object({
  supplier_id: z.uuid(),
  supplier_name: z.string(),
  import_id: z.uuid(),
  filename: z.string(),
  imported_at: z.iso.datetime({ offset: true }),
  row_count: count,
  import_status: z.enum(["DRAFT", "FAILED"]),
  version_id: z.uuid().nullable(),
  review_status: ReviewStatusSchema.nullable(),
});
export type WorkspaceRecord = z.infer<typeof record>;
export const overviewSchema = z.object({
  active_suppliers: count,
  total_imports: count,
  pending_versions: count,
  approved_versions: count,
  queue: z.array(record),
  recent: z.array(record),
});
export const recordsSchema = z.object({ items: z.array(record), total: count });
