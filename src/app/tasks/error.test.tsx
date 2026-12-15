import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import TasksError from "@/app/tasks/error";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

describe("tasks error boundary", () => {
  it("announces the failure and retries by refreshing the server render and resetting", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const reset = vi.fn();
    const user = userEvent.setup();
    render(<TasksError error={new Error("synthetic")} reset={reset} />);

    expect(screen.getByRole("alert")).toHaveTextContent("could not be displayed");
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(refresh).toHaveBeenCalledOnce();
    expect(reset).toHaveBeenCalledOnce();
  });
});
