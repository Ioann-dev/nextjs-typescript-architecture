import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TasksWorkspace } from "@/features/tasks/components/tasks-workspace";
import { DEFAULT_TASK_QUERY } from "@/features/tasks/schemas";
import { prefetchTaskList } from "@/features/tasks/server/prefetch";
import { resetTaskStore } from "@/features/tasks/server/task-store";
import { createApiFetch } from "@/test/api-fetch";
import { setMockSearch } from "@/test/navigation-mock";
import { createTestQueryClient, renderWithQuery } from "@/test/render-with-query";

vi.mock("next/navigation", () => import("@/test/navigation-mock"));

beforeEach(() => {
  resetTaskStore();
  setMockSearch("");
});

describe("server prefetch and hydration", () => {
  it("renders prefetched rows immediately and makes no API request", async () => {
    const apiFetch = createApiFetch();
    vi.stubGlobal("fetch", apiFetch);

    // What the server does…
    const serverClient = createTestQueryClient();
    await prefetchTaskList(serverClient, DEFAULT_TASK_QUERY);
    const state = dehydrate(serverClient);

    // …and what the browser does with it.
    renderWithQuery(
      <HydrationBoundary state={state}>
        <TasksWorkspace />
      </HydrationBoundary>,
    );

    // Synchronously available: no skeleton, no waiting.
    expect(screen.getByRole("table", { name: "Tasks" })).toBeInTheDocument();
    expect(screen.queryByText("Loading tasks")).not.toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(6);

    // Hydrated data is fresh (shared staleTime), so mounting must not refetch.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("falls back to client fetching when nothing was prefetched", async () => {
    const apiFetch = createApiFetch();
    vi.stubGlobal("fetch", apiFetch);

    renderWithQuery(<TasksWorkspace />);

    expect(screen.getByText("Loading tasks")).toBeInTheDocument();
    expect(await screen.findByRole("table", { name: "Tasks" })).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });
});
