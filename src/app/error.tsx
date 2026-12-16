"use client";

import { useEffect } from "react";

import { Container } from "@/components/ui/container";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container className="space-y-4" role="alert">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-muted">
        An unexpected error occurred. You can try the action again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="bg-accent text-accent-foreground min-h-11 rounded-md px-5 text-sm font-medium hover:opacity-90"
      >
        Try again
      </button>
    </Container>
  );
}
