import type { ComponentProps } from "react";

import {
  controlClasses,
  FieldShell,
  useFieldA11y,
  type FieldProps,
} from "@/components/ui/field";
import { cn } from "@/lib/cn";

export interface TextareaProps
  extends Omit<ComponentProps<"textarea">, "id">, FieldProps {
  id?: string | undefined;
}

export function Textarea({
  label,
  hint,
  error,
  hideLabel,
  id,
  required,
  className,
  rows = 4,
  ...props
}: TextareaProps) {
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
      <textarea
        {...a11y.controlProps}
        required={required}
        rows={rows}
        className={cn(controlClasses(Boolean(error)), "py-2", className)}
        {...props}
      />
    </FieldShell>
  );
}
