import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Checkbox, Input, Select, Textarea } from "@/components/ui";

describe("form controls", () => {
  it("expose their label as the accessible name", () => {
    render(
      <>
        <Input label="Name" />
        <Textarea label="Message" />
        <Select label="Topic">
          <option>One</option>
        </Select>
        <Checkbox label="Accept" />
      </>,
    );

    expect(screen.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Message" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Topic" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Accept" })).toBeInTheDocument();
  });

  it("focuses the control when its label is clicked", async () => {
    const user = userEvent.setup();
    render(<Input label="Email" />);
    await user.click(screen.getByText("Email"));
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveFocus();
  });

  it("gives every control a unique id", () => {
    render(
      <>
        <Input label="A" />
        <Input label="B" />
      </>,
    );
    const [a, b] = screen.getAllByRole("textbox");
    expect(a?.id).toBeTruthy();
    expect(a?.id).not.toBe(b?.id);
  });

  it("describes the control with its hint", () => {
    render(<Input label="Email" hint="Use a work address" />);
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription(
      "Use a work address",
    );
  });

  it("marks the control invalid and links the error message", () => {
    render(<Input label="Email" hint="Hint text" error="Enter a valid email" />);
    const input = screen.getByRole("textbox", { name: "Email" });

    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription("Hint text Enter a valid email");
  });

  it("does not mark a valid control invalid", () => {
    render(<Input label="Email" />);
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
  });

  it("hides the decorative required asterisk from the name", () => {
    render(<Input label="Name" required />);
    expect(screen.getByRole("textbox", { name: "Name" })).toBeRequired();
  });

  it("links textarea, select and checkbox errors too", () => {
    render(
      <>
        <Textarea label="Message" error="Too short" />
        <Select label="Topic" error="Pick one">
          <option>One</option>
        </Select>
        <Checkbox label="Accept" error="Required" />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveAccessibleDescription(
      "Too short",
    );
    expect(screen.getByRole("combobox", { name: "Topic" })).toHaveAccessibleDescription(
      "Pick one",
    );
    expect(screen.getByRole("checkbox", { name: "Accept" })).toHaveAccessibleDescription(
      "Required",
    );
  });

  it("toggles a checkbox with the keyboard", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Accept" />);
    await user.tab();
    await user.keyboard(" ");
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("changes a select value with the keyboard", async () => {
    const user = userEvent.setup();
    render(
      <Select label="Topic" defaultValue="a">
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>,
    );
    await user.selectOptions(screen.getByRole("combobox"), "b");
    expect(screen.getByRole("combobox")).toHaveValue("b");
  });
});
