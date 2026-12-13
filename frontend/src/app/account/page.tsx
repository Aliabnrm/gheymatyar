import { AccountPage, ProtectedAppShell } from "@/features/auth";
export default function Page() {
  return (
    <ProtectedAppShell>
      <AccountPage />
    </ProtectedAppShell>
  );
}
