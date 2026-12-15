import type { ComponentProps } from "react";

import {
  controlClasses,
  FieldShell,
  useFieldA11y,
  type FieldProps,
} from "@/components/ui/field";
import { cn } from "@/lib/cn";

export interface SelectProps extends Omit<ComponentProps<"select">, "id">, FieldProps {
  id?: string | undefined;
}

/** Wraps the native `<select>`: free keyboard support, typeahead and mobile pickers. */
export function Select({
  label,
  hint,
  error,
  hideLabel,
  id,
  required,
  className,
  children,
  ...props
}: SelectProps) {
  const a11y = useFieldA11y({ hint, error }, id);
  return (
    <FieldShell
      label={label}
      hint={hint}
      error={error}
      hideLabel={hideLabel}
      a11y={a11y}
      required={required}
    >
      <select
        {...a11y.controlProps}
        required={required}
        className={cn(controlClasses(Boolean(error)), "min-h-11", className)}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  );
}
