import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

/** Decorative placeholder. Pair a group of skeletons with a labelled live region. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("bg-surface-subtle animate-pulse rounded-md", className)}
      {...props}
    />
  );
}
