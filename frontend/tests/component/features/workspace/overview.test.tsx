import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { OverviewPage } from "@/features/workspace/components/overview-page";
const overview = vi.hoisted(() => vi.fn());
vi.mock("@/services/workspace/workspace.hooks", () => ({ useOverview: overview }));
vi.mock("@/services/suppliers", () => ({ useSuppliersQuery: () => ({ data: { items: [] } }) }));
it("links each reported count to its collection and preserves real zeros", () => {
  overview.mockReturnValue({
    data: {
      active_suppliers: 0,
      total_imports: 9,
      pending_versions: 2,
      approved_versions: 3,
      queue: [],
      recent: [],
    },
  });
  render(<OverviewPage />);
  expect(screen.getByRole("link", { name: /۹ اجراهای ورود لیست/ })).toHaveAttribute(
    "href",
    "/price-lists",
  );
  expect(screen.getByRole("link", { name: /۲ در انتظار بررسی/ })).toHaveAttribute(
    "href",
    "/review-queue",
  );
  expect(screen.getByRole("link", { name: /۰ تأمین‌کنندگان فعال/ })).toHaveAttribute(
    "href",
    "/suppliers",
  );
  expect(screen.getByRole("link", { name: /۳ نسخه‌های تأییدشده/ })).toHaveAttribute(
    "href",
    "/price-lists?view=approved",
  );
});
it("offers retry without displaying zero counts when the overview fails", () => {
  overview.mockReturnValue({ isError: true, error: new Error("خطای دریافت"), refetch: vi.fn() });
  render(<OverviewPage />);
  expect(screen.getByRole("button", { name: "تلاش دوباره" })).toBeVisible();
  expect(screen.queryByText("نسخه‌ای در انتظار بررسی نیست")).toBeNull();
});
