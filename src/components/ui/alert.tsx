import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/cn";

export type AlertVariant = "info" | "success" | "warning" | "danger";

export interface AlertProps extends Omit<ComponentProps<"div">, "title"> {
  variant?: AlertVariant;
  title?: ReactNode;
}

const variants: Record<AlertVariant, string> = {
  info: "bg-info-subtle text-info border-info",
  success: "bg-success-subtle text-success border-success",
  warning: "bg-warning-subtle text-warning border-warning",
  danger: "bg-danger-subtle text-danger border-danger",
};

const prefixes: Record<AlertVariant, string> = {
  info: "Information",
  success: "Success",
  warning: "Warning",
  danger: "Error",
};

/**
 * Urgent variants use `role="alert"` (assertive); the rest use `role="status"`
 * (polite). The prefix keeps meaning available without relying on colour alone.
 */
export function Alert({
  variant = "info",
  title,
  className,
  children,
  ...props
}: AlertProps) {
  const urgent = variant === "danger" || variant === "warning";
  return (
    <div
      role={urgent ? "alert" : "status"}
      className={cn("rounded-md border-l-4 p-4 text-sm", variants[variant], className)}
      {...props}
    >
      <p className="font-semibold">
        <span className="sr-only">{prefixes[variant]}: </span>
        {title}
      </p>
      {children ? <div className="text-foreground mt-1">{children}</div> : null}
    </div>
  );
}
