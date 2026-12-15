import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FormDemo } from "@/features/component-showcase/components/form-demo";

afterEach(() => {
  vi.useRealTimers();
});

describe("FormDemo", () => {
  it("shows linked errors and focuses the first invalid field on an empty submit", async () => {
    const user = userEvent.setup();
    render(<FormDemo />);

    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Fix 5 fields to continue");
    const name = screen.getByRole("textbox", { name: /Name/ });
    expect(name).toHaveFocus();
    expect(name).toBeInvalid();
    expect(name).toHaveAccessibleDescription("Enter at least 2 characters.");
    expect(screen.getByRole("checkbox")).toBeInvalid();
  });

  it("clears errors and shows a loading button for a valid submission", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<FormDemo />);

    await user.type(screen.getByRole("textbox", { name: /Name/ }), "Ada Example");
    await user.type(screen.getByRole("textbox", { name: /Email/ }), "ada@example.test");
    await user.selectOptions(screen.getByRole("combobox", { name: /Topic/ }), "bug");
    await user.type(
      screen.getByRole("textbox", { name: /Message/ }),
      "This is long enough.",
    );
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Submit" }));

    const submit = screen.getByRole("button", { name: /Submit/ });
    expect(submit).toBeDisabled();
    expect(submit).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(screen.getByRole("status")).toHaveTextContent(/Form is valid/);
    expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled();
  });
});
