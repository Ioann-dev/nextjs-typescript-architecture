import type { ComponentProps } from "react";

import { useFieldA11y } from "@/components/ui/field";
import { cn } from "@/lib/cn";

export interface CheckboxProps extends Omit<ComponentProps<"input">, "id" | "type"> {
  id?: string | undefined;
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
}

/** Native checkbox with the label wrapping the full hit area (44px target). */
export function Checkbox({ label, hint, error, id, className, ...props }: CheckboxProps) {
  const a11y = useFieldA11y({ hint, error }, id);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-3">
        <input
          {...a11y.controlProps}
          type="checkbox"
          className={cn(
            "accent-accent mt-1 size-5 shrink-0 rounded-sm",
            error && "outline-danger outline-2",
            className,
          )}
          {...props}
        />
        <label htmlFor={a11y.id} className="min-h-7 text-sm font-medium">
          {label}
        </label>
      </div>
      {hint ? (
        <p id={a11y.hintId} className="text-muted pl-8 text-sm">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={a11y.errorId} className="text-danger pl-8 text-sm font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}
