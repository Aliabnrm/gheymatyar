import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        pending:
          "border-transparent bg-[var(--pending-bg)] text-[var(--pending-ink)] before:size-1.5 before:rounded-full before:bg-current",
        approved:
          "border-transparent bg-[var(--approved-bg)] text-[var(--approved-ink)] before:size-1.5 before:rounded-full before:bg-current",
        negative:
          "border-transparent bg-[var(--negative-bg)] text-destructive before:size-1.5 before:rounded-full before:bg-current",
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "border-border bg-background text-foreground",
        destructive: "border-transparent bg-destructive text-white",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
