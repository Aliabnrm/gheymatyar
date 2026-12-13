import { ProtectedAppShell } from "@/features/auth";
import { VersionDetailsPage } from "@/features/price-list-versions";

export default async function PriceListVersionPage({
  params,
  searchParams,
}: {
  params: Promise<{ supplierId: string; versionId: string }>;
  searchParams: Promise<{ item_id?: string | string[] }>;
}) {
  const { supplierId, versionId } = await params;
  const { item_id } = await searchParams;
  return (
    <ProtectedAppShell>
      <VersionDetailsPage supplierId={supplierId} versionId={versionId} selectedItemId={item_id} />
    </ProtectedAppShell>
  );
}
