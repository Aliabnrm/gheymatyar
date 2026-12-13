"use client";

import Link from "next/link";
import { UserRound } from "lucide-react";
import { useRouter } from "next/navigation";

import { AsyncButtonContent } from "@/components/shared/async-button-content";
import { Button } from "@/components/ui/button";
import { useLogoutMutation, type AuthContext } from "@/services/auth";

import { AuthFeedback } from "./auth-feedback";
import { AUTH_ROUTES } from "../model/auth-routes";
import { ORGANIZATION_ROLE_LABELS } from "../model/role-labels";

export function AccountMenu({
  account,
  showOrganization = true,
}: {
  account: AuthContext;
  showOrganization?: boolean;
}) {
  const router = useRouter();
  const logout = useLogoutMutation();

  return (
    <div className="relative flex items-center gap-3">
      <Link
        href="/account"
        aria-label="مشاهده حساب کاربری"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm hover:bg-muted"
      >
        <UserRound
          aria-hidden="true"
          className="size-8 rounded-full bg-accent p-1.5 text-primary"
        />
        {showOrganization && <strong>{account.organization.name}</strong>}
        <bdi className="hidden max-w-48 truncate sm:block">{account.user.email}</bdi>
        <span className="rounded bg-muted px-2 text-xs">
          {ORGANIZATION_ROLE_LABELS[account.membership.role]}
        </span>
      </Link>
      <Button
        variant="outline"
        size="sm"
        type="button"
        disabled={logout.isPending}
        onClick={() =>
          logout.mutate(undefined, {
            onSuccess: () => router.replace(AUTH_ROUTES.loginAfterLogout),
          })
        }
      >
        <AsyncButtonContent
          isPending={logout.isPending}
          idleLabel="خروج"
          pendingLabel="در حال خروج…"
        />
      </Button>
      {logout.error ? (
        <AuthFeedback
          message={logout.error.message}
          className="absolute left-0 top-[calc(100%+0.5rem)] z-20 w-72 bg-card shadow-lg"
        />
      ) : null}
    </div>
  );
}
