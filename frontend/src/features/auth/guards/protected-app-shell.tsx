"use client";

import { Menu, RefreshCw } from "lucide-react";
import { WorkspaceDialog } from "@/components/shared/workspace-dialog";
import { WorkspaceNavigation, workspaceTitle } from "../components/workspace-navigation";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useCurrentAccountQuery } from "@/services/auth";

import { AccountMenu } from "../components/account-menu";
import { AuthFeedback } from "../components/auth-feedback";
import { AuthStatusPanel } from "../components/auth-status-panel";
import { AUTH_ROUTES } from "../model/auth-routes";

export function ProtectedAppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    if (!mobileOpen) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [mobileOpen]);
  const account = useCurrentAccountQuery();
  const isUnauthorized = account.error?.status === 401 || (account.isSuccess && !account.data);

  useEffect(() => {
    if (isUnauthorized) router.replace(AUTH_ROUTES.loginAfterSessionExpired);
  }, [isUnauthorized, router]);

  if (account.isPending || isUnauthorized) {
    return (
      <main className="grid min-h-screen place-items-center bg-background p-5" aria-busy="true">
        <AuthStatusPanel message="در حال بررسی نشست و سازمان جاری…" />
      </main>
    );
  }

  if (account.isError) {
    return (
      <main className="grid min-h-screen place-items-center bg-background p-5">
        <AuthStatusPanel
          message="بازیابی فضای کاری کامل نشد."
          error={
            <AuthFeedback message="دریافت اطلاعات حساب ممکن نشد. اتصال را بررسی و دوباره تلاش کنید." />
          }
          action={
            <Button type="button" onClick={() => account.refetch()}>
              <RefreshCw aria-hidden="true" />
              تلاش دوباره
            </Button>
          }
        />
      </main>
    );
  }

  if (!account.data) return null;

  const nav = { pathname, organization: account.data.organization.name };
  return (
    <div className="workspace-shell" data-collapsed={collapsed}>
      <aside className="workspace-sidebar" data-collapsed={collapsed}>
        <WorkspaceNavigation {...nav} />
      </aside>
      <div className="workspace-content">
        <header className="flex min-h-16 items-center justify-between gap-2 border-b bg-card px-4 lg:px-8">
          <div className="flex items-center gap-2 text-sm">
            <Button
              type="button"
              className="hidden md:inline-flex"
              variant="ghost"
              size="icon"
              aria-label="تغییر عرض ناوبری"
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
            >
              <Menu aria-hidden="true" />
            </Button>
            <Button
              type="button"
              className="md:hidden"
              variant="ghost"
              size="icon"
              aria-label="باز کردن ناوبری"
              aria-haspopup="dialog"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <Menu aria-hidden="true" />
            </Button>
            <span className="hidden text-muted-foreground sm:inline">فضای کاری /</span>
            <strong>{workspaceTitle(pathname)}</strong>
          </div>
          <AccountMenu account={account.data} showOrganization={false} />
        </header>
        <div className="workspace-context">
          <span>{account.data.organization.name}</span>
          <time>
            {new Intl.DateTimeFormat("fa-IR", {
              dateStyle: "long",
              timeZone: "Asia/Tehran",
            }).format(new Date())}
          </time>
        </div>
        {children}
      </div>
      {mobileOpen && (
        <WorkspaceDialog title="فضای کاری" placement="start" onClose={() => setMobileOpen(false)}>
          <WorkspaceNavigation {...nav} onNavigate={() => setMobileOpen(false)} />
        </WorkspaceDialog>
      )}
    </div>
  );
}
