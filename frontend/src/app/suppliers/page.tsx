import { ProtectedAppShell } from "@/features/auth";
import { SuppliersListPage } from "@/features/suppliers";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string | string[] }>;
}) {
  const { intent } = await searchParams;
  return (
    <ProtectedAppShell>
      <SuppliersListPage upload={intent === "upload"} />
    </ProtectedAppShell>
  );
}
