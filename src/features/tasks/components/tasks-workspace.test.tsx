import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TasksWorkspace } from "@/features/tasks/components/tasks-workspace";
import { resetTaskStore } from "@/features/tasks/server/task-store";
import { createApiFetch, failingResponse } from "@/test/api-fetch";
import { getMockSearch, navigationLog, setMockSearch } from "@/test/navigation-mock";
import { createTestQueryClient, renderWithQuery } from "@/test/render-with-query";

vi.mock("next/navigation", () => import("@/test/navigation-mock"));

let apiFetch: ReturnType<typeof createApiFetch>;

beforeEach(() => {
  resetTaskStore();
  setMockSearch("");
  navigationLog.length = 0;
  apiFetch = createApiFetch();
  vi.stubGlobal("fetch", apiFetch);
});

/** Wraps the real route-backed fetch so individual requests can be forced to fail. */
function failRequests(matches: (method: string, url: string) => boolean, status = 500) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
      matches(init?.method ?? "GET", String(input))
        ? failingResponse(status)
        : apiFetch(input, init),
    ),
  );
}

async function renderLoaded() {
  const user = userEvent.setup();
  const view = renderWithQuery(<TasksWorkspace />, createTestQueryClient());
  await screen.findByRole("table", { name: "Tasks" });
  return { user, ...view };
}

const bodyRows = () => screen.getAllByRole("row").slice(1);
const rowTitles = () =>
  bodyRows().map((row) => within(row).getAllByRole("rowheader")[0]?.textContent ?? "");
const summary = () => screen.getByText(/Showing|No tasks found/);

describe("loading, success and URL state", () => {
  it("announces loading with a skeleton, then renders the first page", async () => {
    renderWithQuery(<TasksWorkspace />, createTestQueryClient());

    const loading = screen.getByText("Loading tasks");
    expect(loading).toHaveAttribute("role", "status");
    expect(loading.parentElement).toHaveAttribute("aria-busy", "true");

    await screen.findByRole("table", { name: "Tasks" });
    expect(bodyRows()).toHaveLength(5);
    expect(summary()).toHaveTextContent("Showing 1–5 of 18 tasks");
  });

  it("restores controls and results from the URL", async () => {
    setMockSearch("status=done&pageSize=10&sort=title&order=asc");
    await renderLoaded();

    expect(screen.getByRole("combobox", { name: "Status" })).toHaveValue("done");
    expect(screen.getByRole("combobox", { name: "Rows per page" })).toHaveValue("10");
    expect(screen.getByRole("combobox", { name: "Sort by" })).toHaveValue("title:asc");
    expect(summary()).toHaveTextContent("of 5 tasks");
  });

  it("paginates and keeps the page in the URL", async () => {
    const { user } = await renderLoaded();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => expect(summary()).toHaveTextContent("Showing 6–10 of 18 tasks"));
    expect(getMockSearch()).toBe("page=2");
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
  });

  it("filters by status, resets to page 1 and writes the URL", async () => {
    setMockSearch("page=2");
    const { user } = await renderLoaded();

    await user.selectOptions(screen.getByRole("combobox", { name: "Status" }), "done");

    await waitFor(() => expect(summary()).toHaveTextContent("of 5 tasks"));
    expect(getMockSearch()).toBe("status=done");
    for (const select of screen.getAllByRole("combobox", { name: /^Status for/ }))
      expect(select).toHaveValue("done");
  });

  it("sorts", async () => {
    const { user } = await renderLoaded();
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Sort by" }),
      "title:asc",
    );

    await waitFor(() => expect(rowTitles()[0]).toMatch(/^Add keyboard shortcuts help/));
    expect(getMockSearch()).toBe("sort=title&order=asc");
  });

  it("changes the page size", async () => {
    const { user } = await renderLoaded();
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Rows per page" }),
      "20",
    );
    await waitFor(() => expect(bodyRows()).toHaveLength(18));
  });

  it("debounces search into the URL and filters results", async () => {
    const { user } = await renderLoaded();
    const before = apiFetch.mock.calls.length;

    await user.type(screen.getByRole("searchbox", { name: "Search" }), "accessibility");
    expect(getMockSearch()).toBe(""); // typing alone does not touch the URL

    await waitFor(() => expect(getMockSearch()).toBe("q=accessibility"));
    await waitFor(() => expect(summary()).toHaveTextContent("Showing 1–1 of 1 tasks"));
    expect(apiFetch.mock.calls.length - before).toBe(1); // one request, not one per keystroke
  });

  it("pushes history entries for page, filter and sort changes but replaces while typing", async () => {
    const { user } = await renderLoaded();

    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Status" }), "done");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Sort by" }),
      "title:asc",
    );
    await user.type(screen.getByRole("searchbox", { name: "Search" }), "a");
    await waitFor(() => expect(navigationLog.at(-1)?.type).toBe("replace"));

    expect(navigationLog.slice(0, 3).map((entry) => entry.type)).toEqual([
      "push",
      "push",
      "push",
    ]);
    expect(navigationLog.at(-1)).toMatchObject({ type: "replace" });
  });

  it("corrects an out-of-range page with replace, not a new history entry", async () => {
    setMockSearch("page=99");
    await renderLoaded();
    await waitFor(() => expect(getMockSearch()).toBe("page=4"));
    expect(navigationLog.map((entry) => entry.type)).toEqual(["replace"]);
  });

  it("follows URL changes made elsewhere, such as the Back button", async () => {
    await renderLoaded();
    setMockSearch("q=review");
    await waitFor(() =>
      expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue("review"),
    );
    setMockSearch("");
    await waitFor(() =>
      expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue(""),
    );
  });

  it("corrects a page number beyond the last page", async () => {
    setMockSearch("page=99");
    await renderLoaded();
    await waitFor(() => expect(getMockSearch()).toBe("page=4"));
  });
});

describe("empty and error states", () => {
  it("explains a search with no matches and clears filters", async () => {
    setMockSearch("q=zzzz&status=done");
    const user = userEvent.setup();
    renderWithQuery(<TasksWorkspace />, createTestQueryClient());
    await screen.findByRole("heading", { name: "No matching tasks" });

    await user.click(screen.getByRole("button", { name: "Clear filters" }));

    await waitFor(() => expect(getMockSearch()).toBe(""));
    expect(await screen.findByRole("table", { name: "Tasks" })).toBeInTheDocument();
  });

  it("shows a first-run empty state when there are no tasks at all", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ items: [], page: 1, pageSize: 5, total: 0, totalPages: 1 }),
      ),
    );
    renderWithQuery(<TasksWorkspace />, createTestQueryClient());

    expect(
      await screen.findByRole("heading", { name: "No tasks yet" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "New task" })).toHaveLength(2);
  });

  it("shows an alert on load failure and recovers with Try again", async () => {
    failRequests(() => true, 404);
    const user = userEvent.setup();
    renderWithQuery(<TasksWorkspace />, createTestQueryClient({ retry: false }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Tasks could not be loaded");

    vi.stubGlobal("fetch", apiFetch);
    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("table", { name: "Tasks" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("rejects a malformed server response with the error state, not a crash", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ items: "nope" })),
    );
    renderWithQuery(<TasksWorkspace />, createTestQueryClient({ retry: false }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "did not match the expected format",
    );
  });
});

describe("create", () => {
  it("validates, creates, announces success and returns focus to the opener", async () => {
    const { user } = await renderLoaded();
    const opener = screen.getByRole("button", { name: "New task" });

    await user.click(opener);
    const dialog = await screen.findByRole("dialog", { name: "New task" });
    await user.click(within(dialog).getByRole("button", { name: "Create task" }));
    expect(
      within(dialog).getByText("Title must be at least 3 characters."),
    ).toBeInTheDocument();
    expect(apiFetch.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);

    await user.type(
      within(dialog).getByRole("textbox", { name: /Title/ }),
      "Integration test task",
    );
    await user.click(within(dialog).getByRole("button", { name: "Create task" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(
      screen.getByText("Task “Integration test task” was created."),
    ).toBeInTheDocument();
    await waitFor(() => expect(summary()).toHaveTextContent("of 19 tasks"));
    expect(rowTitles()[0]).toMatch(/^Integration test task/); // newest first
    expect(opener).toHaveFocus();
  });

  it("keeps the dialog open and explains a server failure", async () => {
    failRequests((method) => method === "POST");
    const { user } = await renderLoaded();

    await user.click(screen.getByRole("button", { name: "New task" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByRole("textbox", { name: /Title/ }), "Will fail");
    await user.click(within(dialog).getByRole("button", { name: "Create task" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Synthetic failure.",
    );
    expect(within(dialog).getByRole("textbox", { name: /Title/ })).toHaveValue(
      "Will fail",
    );
    expect(within(dialog).getByRole("button", { name: "Create task" })).toBeEnabled();
  });

  it("closes with Escape and returns focus without creating anything", async () => {
    const { user } = await renderLoaded();
    const opener = screen.getByRole("button", { name: "New task" });
    await user.click(opener);
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });
});

describe("edit", () => {
  it("prefills the form, saves and returns focus to the row's Edit button", async () => {
    const { user } = await renderLoaded();
    const edit = screen.getByRole("button", { name: "Edit Collect feedback themes" });

    await user.click(edit);
    const dialog = await screen.findByRole("dialog", { name: "Edit task" });
    const title = within(dialog).getByRole("textbox", { name: /Title/ });
    expect(title).toHaveValue("Collect feedback themes");

    await user.clear(title);
    await user.type(title, "Collect feedback themes (v2)");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(
      screen.getByText("Task “Collect feedback themes (v2)” was updated."),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(rowTitles()[0]).toMatch(/^Collect feedback themes \(v2\)/),
    );
    expect(
      screen.getByRole("button", { name: "Edit Collect feedback themes (v2)" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(edit).toHaveFocus());
  });
});

describe("delete", () => {
  it("asks for confirmation and does nothing when cancelled", async () => {
    const { user } = await renderLoaded();
    await user.click(
      screen.getByRole("button", { name: "Delete Collect feedback themes" }),
    );

    const dialog = await screen.findByRole("dialog", { name: "Delete this task?" });
    expect(dialog).toHaveTextContent("Collect feedback themes");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(summary()).toHaveTextContent("of 18 tasks");
    expect(apiFetch.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(false);
  });

  it("deletes after confirmation, announces it and does not strand focus on <body>", async () => {
    const { user } = await renderLoaded();
    await user.click(
      screen.getByRole("button", { name: "Delete Collect feedback themes" }),
    );
    await user.click(await screen.findByRole("button", { name: "Delete task" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(
      screen.getByText("Task “Collect feedback themes” was deleted."),
    ).toBeInTheDocument();
    await waitFor(() => expect(summary()).toHaveTextContent("of 17 tasks"));
    expect(
      screen.queryByText("Collect feedback themes", { selector: "span" }),
    ).not.toBeInTheDocument();
    expect(document.body).not.toHaveFocus();
  });

  it("keeps the dialog open and reports a failed delete", async () => {
    failRequests((method) => method === "DELETE");
    const { user } = await renderLoaded();
    await user.click(
      screen.getByRole("button", { name: "Delete Collect feedback themes" }),
    );
    await user.click(await screen.findByRole("button", { name: "Delete task" }));

    const dialog = screen.getByRole("dialog");
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Synthetic failure.",
    );
    expect(within(dialog).getByRole("button", { name: "Delete task" })).toBeEnabled();
    expect(summary()).toHaveTextContent("of 18 tasks");
  });
});

describe("inline status change", () => {
  it("updates the status and announces it", async () => {
    const { user } = await renderLoaded();
    const select = screen.getByRole("combobox", {
      name: "Status for Collect feedback themes",
    });

    await user.selectOptions(select, "done");

    expect(
      await screen.findByText("“Collect feedback themes” moved to Done."),
    ).toBeInTheDocument();
    expect(select).toHaveValue("done");
  });

  it("reverts and reports the failure when the server rejects the change", async () => {
    failRequests((method) => method === "PATCH");
    const { user } = await renderLoaded();
    const select = screen.getByRole("combobox", {
      name: "Status for Collect feedback themes",
    });
    const original = (select as HTMLSelectElement).value;

    await user.selectOptions(select, "done");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The change was reverted.",
    );
    await waitFor(() => expect(select).toHaveValue(original));
  });
});

describe("failure recovery with existing data", () => {
  it("keeps the last results visible and offers a retry when a refresh fails", async () => {
    const { user, client } = await renderLoaded();

    failRequests(() => true, 404);
    await client.invalidateQueries();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Could not refresh the list");
    expect(screen.getByRole("table", { name: "Tasks" })).toBeInTheDocument(); // stale rows stay

    vi.stubGlobal("fetch", apiFetch);
    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });
});
