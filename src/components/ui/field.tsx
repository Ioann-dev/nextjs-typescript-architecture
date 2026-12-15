import { useId, type ReactNode } from "react";

import { cn } from "@/lib/cn";

export interface FieldProps {
  /** Visible label. Required: every control must have an accessible name. */
  label: string;
  hint?: string | undefined;
  /** Validation message. Its presence marks the control as invalid. */
  error?: string | undefined;
  /** Keeps the label for assistive tech but hides it visually (e.g. inside table rows). */
  hideLabel?: boolean | undefined;
}

interface FieldA11y {
  id: string;
  hintId: string | undefined;
  errorId: string | undefined;
  controlProps: {
    id: string;
    "aria-invalid": true | undefined;
    "aria-describedby": string | undefined;
  };
}

/** Derives stable ids and ARIA wiring so label, hint and error stay associated. */
export function useFieldA11y(
  { hint, error }: Pick<FieldProps, "hint" | "error">,
  providedId?: string,
): FieldA11y {
  const generated = useId();
  const id = providedId ?? generated;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return {
    id,
    hintId,
    errorId,
    controlProps: {
      id,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy,
    },
  };
}

interface FieldShellProps extends FieldProps {
  a11y: FieldA11y;
  required?: boolean | undefined;
  children: ReactNode;
}

export function FieldShell({
  label,
  hint,
  error,
  hideLabel,
  a11y,
  required,
  children,
}: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={a11y.id}
        className={cn("text-sm font-medium", hideLabel && "sr-only")}
      >
        {label}
        {required ? (
          <span aria-hidden="true" className="text-danger">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint ? (
        <p id={a11y.hintId} className="text-muted text-sm">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={a11y.errorId} className="text-danger text-sm font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function controlClasses(invalid: boolean): string {
  return cn(
    "w-full rounded-md border bg-surface px-3 text-foreground placeholder:text-muted",
    "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-70",
    invalid ? "border-danger" : "border-border-strong",
  );
}
