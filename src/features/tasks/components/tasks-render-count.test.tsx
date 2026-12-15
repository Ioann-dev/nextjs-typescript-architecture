import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type * as Labels from "@/features/tasks/lib/labels";

import { TasksWorkspace } from "@/features/tasks/components/tasks-workspace";
import { resetTaskStore } from "@/features/tasks/server/task-store";
import { createApiFetch } from "@/test/api-fetch";
import { setMockSearch } from "@/test/navigation-mock";
import { createTestQueryClient, renderWithQuery } from "@/test/render-with-query";

vi.mock("next/navigation", () => import("@/test/navigation-mock"));

// `formatDate` runs once per row render, so its call count is a direct render counter.
const rowRenders = vi.hoisted(() => ({ count: 0 }));
vi.mock("@/features/tasks/lib/labels", async (importOriginal) => {
  const original = await importOriginal<typeof Labels>();
  return {
    ...original,
    formatDate: (iso: string) => {
      rowRenders.count += 1;
      return original.formatDate(iso);
    },
  };
});

let apiFetch: ReturnType<typeof createApiFetch>;
const listRequests = () =>
  apiFetch.mock.calls.filter(([, init]) => (init?.method ?? "GET") === "GET").length;

beforeEach(() => {
  resetTaskStore();
  setMockSearch("");
  apiFetch = createApiFetch();
  vi.stubGlobal("fetch", apiFetch);
  rowRenders.count = 0;
});

describe("render efficiency", () => {
  it("does not re-render task rows when only dialog state changes", async () => {
    const user = userEvent.setup();
    renderWithQuery(<TasksWorkspace />, createTestQueryClient());
    await screen.findByRole("table", { name: "Tasks" });
    await waitFor(() => expect(rowRenders.count).toBeGreaterThan(0));
    const afterLoad = rowRenders.count;

    await user.click(screen.getByRole("button", { name: "New task" }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    console.log(
      `ROW RENDERS after load: ${afterLoad}, after open/close dialog: ${rowRenders.count}`,
    );
    expect(rowRenders.count).toBe(afterLoad);
  });

  it("re-renders only the row whose task changed", async () => {
    const user = userEvent.setup();
    renderWithQuery(<TasksWorkspace />, createTestQueryClient());
    await screen.findByRole("table", { name: "Tasks" });
    const afterLoad = rowRenders.count;

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Status for Collect feedback themes" }),
      "done",
    );
    await screen.findByText("“Collect feedback themes” moved to Done.");
    await waitFor(() => expect(listRequests()).toBe(2)); // the post-mutation refetch
    await waitFor(() => expect(rowRenders.count).toBeGreaterThan(afterLoad));

    // One row changed. Without memoisation every one of the 5 rows would render again
    // on each cache update (the optimistic patch and the refetch).
    expect(rowRenders.count - afterLoad).toBeLessThanOrEqual(2);
  });
});
