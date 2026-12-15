import { act, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TasksWorkspace } from "@/features/tasks/components/tasks-workspace";
import { resetTaskStore } from "@/features/tasks/server/task-store";
import { createApiFetch } from "@/test/api-fetch";
import { setMockSearch } from "@/test/navigation-mock";
import { createTestQueryClient, renderWithQuery } from "@/test/render-with-query";

vi.mock("next/navigation", () => import("@/test/navigation-mock"));

/** A fetch that never answers on its own but rejects when aborted, like the real one. */
function hangingFetch() {
  const signals: AbortSignal[] = [];
  const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
    if (init?.signal) signals.push(init.signal);
    return new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () =>
        reject(new DOMException("Aborted", "AbortError")),
      );
    });
  });
  return { fetchMock, signals };
}

beforeEach(() => {
  resetTaskStore();
  setMockSearch("");
});

describe("cancellation", () => {
  it("aborts the in-flight request when the user changes the filters", async () => {
    const { fetchMock, signals } = hangingFetch();
    vi.stubGlobal("fetch", fetchMock);
    renderWithQuery(<TasksWorkspace />, createTestQueryClient());
    await waitFor(() => expect(signals).toHaveLength(1));
    expect(signals[0]?.aborted).toBe(false);

    // A different query key: nobody is waiting for the first response any more.
    vi.stubGlobal("fetch", createApiFetch());
    act(() => setMockSearch("status=done"));

    await waitFor(() => expect(signals[0]?.aborted).toBe(true));
    expect(await screen.findByRole("table", { name: "Tasks" })).toBeInTheDocument();
  });

  it("aborts the in-flight request when the page unmounts", async () => {
    const { fetchMock, signals } = hangingFetch();
    vi.stubGlobal("fetch", fetchMock);
    const { unmount, client } = renderWithQuery(
      <TasksWorkspace />,
      createTestQueryClient(),
    );
    await waitFor(() => expect(signals).toHaveLength(1));

    unmount();
    await waitFor(() => expect(signals[0]?.aborted).toBe(true));
    expect(client.isFetching()).toBe(0);
  });
});
