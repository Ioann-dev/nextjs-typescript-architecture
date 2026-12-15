import Link from "next/link";
import type { ComponentProps } from "react";

import {
  buttonBase,
  buttonSizes,
  buttonVariants,
  type ButtonSize,
  type ButtonVariant,
} from "@/components/ui/button";
import { cn } from "@/lib/cn";

type LinkButtonProps = ComponentProps<typeof Link> & {
  variant?: Exclude<ButtonVariant, "danger">;
  size?: ButtonSize;
};

/** A link styled as a button. Navigation stays a real anchor for correct semantics. */
export function LinkButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: LinkButtonProps) {
  return (
    <Link
      className={cn(buttonBase, buttonVariants[variant], buttonSizes[size], className)}
      {...props}
    />
  );
}
