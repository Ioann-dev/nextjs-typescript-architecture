import type { ComponentProps } from "react";

import {
  controlClasses,
  FieldShell,
  useFieldA11y,
  type FieldProps,
} from "@/components/ui/field";
import { cn } from "@/lib/cn";

export interface InputProps extends Omit<ComponentProps<"input">, "id">, FieldProps {
  id?: string | undefined;
}

export function Input({
  label,
  hint,
  error,
  hideLabel,
  id,
  required,
  className,
  ...props
}: InputProps) {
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
      <input
        {...a11y.controlProps}
        required={required}
        className={cn(controlClasses(Boolean(error)), "min-h-11", className)}
        {...props}
      />
    </FieldShell>
  );
}
