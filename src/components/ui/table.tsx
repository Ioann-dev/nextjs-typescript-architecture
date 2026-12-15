import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

interface TableProps extends ComponentProps<"table"> {
  /** Required: names the table for screen-reader users. */
  caption: string;
}

/**
 * The wrapper is a focusable, labelled region so keyboard users can scroll wide
 * tables horizontally on small screens. It is `relative` so absolutely positioned
 * `sr-only` content inside the table is clipped with it; otherwise it escapes the
 * scroll container and widens the whole page.
 */
export function Table({ caption, className, children, ...props }: TableProps) {
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="border-border relative overflow-x-auto rounded-lg border"
    >
      <table className={cn("w-full text-left text-sm", className)} {...props}>
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function TableHead({ className, ...props }: ComponentProps<"thead">) {
  return <thead className={cn("bg-surface-subtle", className)} {...props} />;
}

export function TableBody({ className, ...props }: ComponentProps<"tbody">) {
  return <tbody className={cn("divide-border divide-y", className)} {...props} />;
}

export function TableRow({ className, ...props }: ComponentProps<"tr">) {
  return <tr className={className} {...props} />;
}

export function TableHeaderCell({
  className,
  scope = "col",
  ...props
}: ComponentProps<"th">) {
  return (
    <th
      scope={scope}
      className={cn("px-4 py-3 font-semibold whitespace-nowrap", className)}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: ComponentProps<"td">) {
  return <td className={cn("px-4 py-3", className)} {...props} />;
}
