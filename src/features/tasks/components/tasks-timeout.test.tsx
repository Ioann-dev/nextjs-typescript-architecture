import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type * as Client from "@/lib/api/client";
import { TasksWorkspace } from "@/features/tasks/components/tasks-workspace";
import { resetTaskStore } from "@/features/tasks/server/task-store";
import { createApiFetch } from "@/test/api-fetch";
import { setMockSearch } from "@/test/navigation-mock";
import { createTestQueryClient, renderWithQuery } from "@/test/render-with-query";

vi.mock("next/navigation", () => import("@/test/navigation-mock"));

// Run the real client, with a short timeout so the test does not wait ten seconds.
vi.mock("@/lib/api/client", async (importOriginal) => {
  const original = await importOriginal<typeof Client>();
  return {
    ...original,
    createApiClient: (options: Parameters<typeof original.createApiClient>[0]) =>
      original.createApiClient({ ...options, timeoutMs: 50 }),
  };
});

beforeEach(() => {
  resetTaskStore();
  setMockSearch("");
});

describe("request timeout, end to end through the UI", () => {
  it("shows a recoverable error when the server never responds, then recovers", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_input: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      ),
    );
    const user = userEvent.setup();
    renderWithQuery(<TasksWorkspace />, createTestQueryClient({ retry: false }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Tasks could not be loaded");
    expect(alert).toHaveTextContent("timed out after 50 ms");

    vi.stubGlobal("fetch", createApiFetch());
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() =>
      expect(screen.getByRole("table", { name: "Tasks" })).toBeInTheDocument(),
    );
  });
});
