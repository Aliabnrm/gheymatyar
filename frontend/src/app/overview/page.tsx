import { ProtectedAppShell } from "@/features/auth";
import { OverviewPage } from "@/features/workspace";
export default function Page() {
  return (
    <ProtectedAppShell>
      <OverviewPage />
    </ProtectedAppShell>
  );
}
