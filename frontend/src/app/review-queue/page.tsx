import { ProtectedAppShell } from "@/features/auth";
import { RecordsPage } from "@/features/workspace";
export default function Page() {
  return (
    <ProtectedAppShell>
      <RecordsPage view="queue" />
    </ProtectedAppShell>
  );
}
