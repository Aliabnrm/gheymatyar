import Link from "next/link";
import {
  ArrowLeftRight,
  Box,
  LayoutGrid,
  UserRound,
  Files,
  ListChecks,
  Search,
} from "lucide-react";

const routes = [
  { href: "/overview", label: "نمای کلی", icon: LayoutGrid },
  { href: "/current-prices", label: "قیمت جاری کالاها", icon: Search },
  { href: "/suppliers", label: "تأمین‌کنندگان", icon: Box },
  { href: "/price-lists", label: "لیست‌های قیمت", icon: Files },
  { href: "/review-queue", label: "صف بررسی", icon: ListChecks },
  { href: "/", label: "مقایسه دو فایل", icon: ArrowLeftRight },
  { href: "/account", label: "حساب کاربری", icon: UserRound },
] as const;

export function workspaceTitle(path: string) {
  if (path.includes("/price-list-versions/")) return "بررسی نسخه";
  if (path.endsWith("/imports/new")) return "بارگذاری لیست قیمت";
  if (path.includes("/imports/")) return "جزئیات فایل";
  return (
    routes.find((route) => route.href === path || path.startsWith(route.href + "/"))?.label ??
    "فضای کاری"
  );
}

export function WorkspaceNavigation({
  pathname,
  organization,
  onNavigate,
}: {
  pathname: string;
  organization: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="workspace-navigation">
      <Link
        href="/overview"
        onClick={onNavigate}
        aria-label="قیمت‌یار، نمای کلی"
        className="flex items-center gap-3 text-white"
      >
        <svg
          aria-hidden="true"
          className="size-10 shrink-0 rounded-xl bg-[#25a39a] p-2 text-[#102e33]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 19h18M5 15l5-5 4 2 6-7m-5 0h5v5" />
        </svg>
        <span className="rail-label">
          <b className="block text-xl">قیمت‌یار</b>
          <span className="text-sm text-[#c5d3e7]">مدیریت لیست‌های قیمت</span>
        </span>
      </Link>
      <div className="rail-label rounded-lg border border-[#39516d] bg-[#1e3452] px-3 py-2 text-sm">
        <span className="block text-[#c5d3e7]">سازمان</span>
        <strong className="break-words text-white">{organization}</strong>
      </div>
      <span className="rail-label -mb-3 px-2 text-sm text-[#c5d3e7]">فضای کاری</span>
      <nav aria-label="ناوبری اصلی" className="flex flex-1 flex-col gap-1">
        {routes.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            title={label}
            aria-label={label}
            onClick={onNavigate}
            aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}
            className={
              href === "/account"
                ? "workspace-nav-link mt-auto border-t border-[#39516d]"
                : "workspace-nav-link"
            }
          >
            <Icon aria-hidden="true" size={19} strokeWidth={1.65} className="shrink-0" />
            <span className="rail-label">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
