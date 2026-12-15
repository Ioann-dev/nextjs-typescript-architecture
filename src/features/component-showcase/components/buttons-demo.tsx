"use client";

import { useEffect, useRef, useState } from "react";

import { Button, type ButtonVariant } from "@/components/ui";

const variants: readonly ButtonVariant[] = ["primary", "secondary", "ghost", "danger"];

export function ButtonsDemo() {
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function simulateWork() {
    setLoading(true);
    timer.current = setTimeout(() => setLoading(false), 1800);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        {variants.map((variant) => (
          <Button key={variant} variant={variant}>
            {variant}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
        <Button disabled>Disabled</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button loading={loading} onClick={simulateWork}>
          {loading ? "Saving" : "Save changes"}
        </Button>
        <Button variant="secondary" loading>
          Always loading
        </Button>
        <p className="text-muted text-sm">
          Loading buttons are disabled and set <code>aria-busy</code>.
        </p>
      </div>
    </div>
  );
}
