import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { createQueryClient } from "@/core/query/query-client";
import { ComparisonWorkspace } from "@/features/price-list-comparison/components/comparison-workspace";

vi.mock("@/services/price-list-comparison/price-list-comparison.api", () => ({
  comparePriceListsApi: async () => ({
    items: [],
    summary: {
      old_items: 0,
      new_items: 0,
      added: 0,
      removed: 0,
      price_changed: 0,
      price_increased: 0,
      price_decreased: 0,
      unchanged: 0,
      metadata_only_changed: 0,
      high_risk: 0,
    },
  }),
}));

it("withdraws the previous result as soon as the user replaces a workbook", async () => {
  const user = userEvent.setup();
  const view = render(
    <QueryClientProvider client={createQueryClient()}>
      <ComparisonWorkspace />
    </QueryClientProvider>,
  );
  const inputs = view.container.querySelectorAll<HTMLInputElement>("input[type=file]");
  const oldInput = inputs.item(0);
  const newInput = inputs.item(1);
  await user.upload(oldInput, new File(["old"], "old.xlsx"));
  await user.upload(newInput, new File(["new"], "new.xlsx"));
  await user.click(screen.getByRole("button", { name: /مقایسه دو نسخه/ }));
  expect(await screen.findByRole("heading", { name: "نتیجه مقایسه" })).toBeVisible();
  await user.upload(newInput, new File(["next"], "next.xlsx"));
  expect(screen.queryByRole("heading", { name: "نتیجه مقایسه" })).toBeNull();
});
