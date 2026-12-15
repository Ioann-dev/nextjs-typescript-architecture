import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import { Suspense } from "react";

import { Alert } from "@/components/ui/alert";
import { Container } from "@/components/ui/container";
import { TasksSkeleton, TasksWorkspace } from "@/features/tasks";
import { taskListQuerySchema } from "@/features/tasks/schemas";
import { prefetchTaskList } from "@/features/tasks/server/prefetch";
import { getQueryClient } from "@/lib/query/server";

export const metadata: Metadata = {
  title: "Tasks",
  description:
    "A typed API client, TanStack Query, React Hook Form and URL state in a task manager demo.",
};

// The list depends on the URL and on mutable server data, so it is rendered per
// request. Reading `searchParams` would opt in implicitly; stating it documents intent.
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function TasksPage({ searchParams }: { searchParams: SearchParams }) {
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

      {/* The shell above streams immediately; only the data-dependent part suspends. */}
      <Suspense fallback={<TasksSkeleton />}>
        <TasksData searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

/** Server Component: prefetch on the server, hydrate the client cache. */
async function TasksData({ searchParams }: { searchParams: SearchParams }) {
  // Same parser the client uses for the URL, so both sides derive the same cache key.
  const query = taskListQuerySchema.parse(await searchParams);

  const queryClient = getQueryClient();
  await prefetchTaskList(queryClient, query);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TasksWorkspace />
    </HydrationBoundary>
  );
}
