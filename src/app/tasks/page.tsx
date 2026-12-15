import type { Metadata } from "next";
import { Suspense } from "react";

import { Alert, Container } from "@/components/ui";
import { TasksSkeleton, TasksWorkspace } from "@/features/tasks";

export const metadata: Metadata = {
  title: "Tasks",
  description:
    "A typed API client, TanStack Query, React Hook Form and URL state in a task manager demo.",
};

export default function TasksPage() {
  return (
    <Container className="space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Tasks</h1>
        <p className="text-muted max-w-2xl">
          A demonstration of typed API integration, server-state caching, validated forms
          and URL-driven list state. The filters you choose are kept in the address bar,
          so the view can be shared or restored.
        </p>
        <Alert variant="info" title="Demo data">
          Tasks are synthetic and stored in server memory only. They reset when the server
          restarts and are not suitable for real data.
        </Alert>
      </header>

      {/* useSearchParams requires a Suspense boundary in statically rendered pages. */}
      <Suspense fallback={<TasksSkeleton />}>
        <TasksWorkspace />
      </Suspense>
    </Container>
  );
}
