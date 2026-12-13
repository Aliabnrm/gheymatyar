import { ProtectedAppShell } from "@/features/auth";
import { RecordsPage } from "@/features/workspace";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const { view } = await searchParams;
  const filter =
    view === "approved" || view === "draft" || view === "rejected" || view === "failed"
      ? view
      : "all";
  return (
    <ProtectedAppShell>
      <RecordsPage key={filter} view={filter} />
    </ProtectedAppShell>
  );
}
