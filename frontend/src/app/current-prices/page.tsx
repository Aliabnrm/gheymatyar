import { ProtectedAppShell } from "@/features/auth";
import { CurrentPricesPage } from "@/features/current-prices";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <ProtectedAppShell>
      <CurrentPricesPage searchParams={await searchParams} />
    </ProtectedAppShell>
  );
}
