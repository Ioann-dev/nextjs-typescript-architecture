import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TaskForm } from "@/features/tasks/components/task-form";
import { ApiError } from "@/lib/api";

function setup(onSubmit = vi.fn(() => Promise.resolve())) {
  const onCancel = vi.fn();
  const user = userEvent.setup();
  render(<TaskForm submitLabel="Create task" onSubmit={onSubmit} onCancel={onCancel} />);
  return { user, onSubmit, onCancel };
}

const title = () => screen.getByRole("textbox", { name: /Title/ });
const submit = () => screen.getByRole("button", { name: /Create task/ });

describe("TaskForm", () => {
  it("labels every control", () => {
    setup();
    expect(title()).toBeRequired();
    expect(
      screen.getByRole("textbox", { name: "Description" }),
    ).toHaveAccessibleDescription("Optional. Up to 500 characters.");
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveValue("todo");
    expect(screen.getByRole("combobox", { name: "Priority" })).toHaveValue("medium");
  });

  it("blocks an invalid submit, shows field messages and focuses the first invalid field", async () => {
    const { user, onSubmit } = setup();
    await user.click(submit());

    expect(onSubmit).not.toHaveBeenCalled();
    expect(title()).toBeInvalid();
    expect(title()).toHaveAccessibleDescription("Title must be at least 3 characters.");
    expect(title()).toHaveFocus();
  });

  it("validates a field when it loses focus after being touched", async () => {
    const { user } = setup();
    await user.type(title(), "ab");
    await user.tab();
    expect(title()).toHaveAccessibleDescription("Title must be at least 3 characters.");
  });

  it("submits trimmed, typed values", async () => {
    const { user, onSubmit } = setup();
    await user.type(title(), "  Write the docs  ");
    await user.selectOptions(screen.getByRole("combobox", { name: "Priority" }), "high");
    await user.click(submit());

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledWith({
      title: "Write the docs",
      description: "",
      status: "todo",
      priority: "high",
    });
  });

  it("prevents duplicate submissions and shows a pending state", async () => {
    let finish: () => void = () => undefined;
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const { user } = setup(onSubmit);
    await user.type(title(), "Valid title");

    await user.click(submit());
    await user.click(submit());
    await user.type(title(), "{Enter}");

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(submit()).toBeDisabled();
    expect(submit()).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();

    finish();
    await vi.waitFor(() => expect(submit()).toBeEnabled());
  });

  it("maps server field errors onto the matching inputs and focuses the first", async () => {
    const onSubmit = vi.fn(() =>
      Promise.reject(
        new ApiError({
          kind: "http",
          status: 422,
          message: "Invalid",
          fieldErrors: { title: "That title is reserved." },
        }),
      ),
    );
    const { user } = setup(onSubmit);
    await user.type(title(), "Valid title");
    await user.click(submit());

    expect(await screen.findByText("That title is reserved.")).toBeInTheDocument();
    expect(title()).toBeInvalid();
    expect(title()).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows non-field API errors in an alert", async () => {
    const onSubmit = vi.fn(() =>
      Promise.reject(
        new ApiError({ kind: "http", status: 409, message: "The demo store is full." }),
      ),
    );
    const { user } = setup(onSubmit);
    await user.type(title(), "Valid title");
    await user.click(submit());

    expect(await screen.findByRole("alert")).toHaveTextContent("The demo store is full.");
  });

  it("shows a generic message for unexpected failures without leaking details", async () => {
    const onSubmit = vi.fn(() => Promise.reject(new Error("secret stack detail")));
    const { user } = setup(onSubmit);
    await user.type(title(), "Valid title");
    await user.click(submit());

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Something went wrong. Please try again.");
    expect(alert).not.toHaveTextContent("secret");
  });

  it("lets the user cancel", async () => {
    const { user, onCancel } = setup();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("prefills edit values", () => {
    render(
      <TaskForm
        submitLabel="Save changes"
        defaultValues={{
          title: "Existing",
          description: "Notes",
          status: "done",
          priority: "high",
        }}
        onSubmit={() => Promise.resolve()}
        onCancel={() => undefined}
      />,
    );
    expect(title()).toHaveValue("Existing");
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveValue("done");
  });
});
