import Link from "next/link";
import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

type LinkButtonProps = ComponentProps<typeof Link> & {
  variant?: "primary" | "secondary";
};

const variants = {
  primary: "bg-accent text-accent-foreground hover:opacity-90",
  secondary: "border border-border text-foreground hover:bg-surface",
} as const;

export function LinkButton({
  variant = "primary",
  className,
  ...props
}: LinkButtonProps) {
  return (
    <Link
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-md px-5 text-sm font-medium transition-opacity",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
