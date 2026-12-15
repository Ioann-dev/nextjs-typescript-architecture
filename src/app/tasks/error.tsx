"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

interface TasksErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Route-level error boundary. The shell (header, navigation, theme) stays mounted;
 * only the page area is replaced. Recovery re-runs the server render *and* resets
 * the boundary, otherwise the same failed server result would be shown again.
 */
export default function TasksError({ error, reset }: TasksErrorProps) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
  }, [error]);

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <Container className="space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Tasks</h1>
      <Alert variant="danger" title="The task list could not be displayed">
        Something went wrong while rendering this page. Your data is unaffected.
      </Alert>
      <Button onClick={retry}>Try again</Button>
    </Container>
  );
}
