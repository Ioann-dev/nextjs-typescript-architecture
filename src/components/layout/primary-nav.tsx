"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";

import type { NavigationItem } from "@/config/site";
import { cn } from "@/lib/cn";
import { isActivePath } from "@/lib/navigation";

interface PrimaryNavProps {
  items: readonly NavigationItem[];
}

/**
 * Client Component: it needs the current pathname and local open/closed state.
 * Everything else in the header stays on the server; only this island hydrates.
 */
export function PrimaryNav({ items }: PrimaryNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <nav aria-label="Primary">
      <button
        type="button"
        className="border-border hover:bg-surface inline-flex min-h-11 items-center rounded-md border px-4 text-sm font-medium sm:hidden"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Close menu" : "Menu"}
      </button>

      <ul
        id={menuId}
        className={cn(
          "border-border bg-background absolute inset-x-0 top-full flex-col gap-1 border-b p-4 sm:static sm:flex sm:flex-row sm:border-0 sm:bg-transparent sm:p-0",
          open ? "flex" : "hidden",
        )}
      >
        {items.map((item) => {
          const active = isActivePath(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={cn(
                  "hover:bg-surface flex min-h-11 items-center rounded-md px-3 text-sm font-medium",
                  active ? "text-accent underline underline-offset-4" : "text-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
