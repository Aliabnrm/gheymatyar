"use client";
import { useCurrentAccountQuery } from "@/services/auth";
import { ORGANIZATION_ROLE_LABELS } from "../model/role-labels";
export function AccountPage() {
  const account = useCurrentAccountQuery().data;
  if (!account) return null;
  return (
    <main className="workspace-page grid gap-5">
      <h1>حساب کاربری</h1>
      <section className="workspace-panel">
        <h2>عضویت در سازمان</h2>
        <dl className="grid gap-5 p-5 sm:grid-cols-3">
          <div>
            <dt>سازمان</dt>
            <dd className="font-bold">{account.organization.name}</dd>
          </div>
          <div>
            <dt>ایمیل</dt>
            <dd>
              <bdi>{account.user.email}</bdi>
            </dd>
          </div>
          <div>
            <dt>نقش</dt>
            <dd>{ORGANIZATION_ROLE_LABELS[account.membership.role]}</dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
