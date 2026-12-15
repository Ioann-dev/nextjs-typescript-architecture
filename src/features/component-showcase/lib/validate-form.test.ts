import { describe, expect, it } from "vitest";

import { validateShowcaseForm } from "@/features/component-showcase/lib/validate-form";

const valid = {
  name: "Ada Example",
  email: "ada@example.test",
  topic: "question",
  message: "A sufficiently long message.",
  accept: true,
};

describe("validateShowcaseForm", () => {
  it("accepts valid input", () => {
    expect(validateShowcaseForm(valid)).toEqual({ success: true });
  });

  it("reports an error per invalid field and the first invalid field in form order", () => {
    const result = validateShowcaseForm({
      ...valid,
      name: "",
      email: "nope",
      accept: false,
    });
    expect(result.success).toBe(false);
    if (result.success) return;

    expect(Object.keys(result.errors).sort()).toEqual(["accept", "email", "name"]);
    expect(result.firstInvalid).toBe("name");
  });

  it("treats missing values (null from FormData) as invalid", () => {
    const result = validateShowcaseForm({
      name: null,
      email: null,
      topic: null,
      message: null,
      accept: false,
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(Object.keys(result.errors)).toHaveLength(5);
  });

  it("enforces the message length limits", () => {
    const tooLong = validateShowcaseForm({ ...valid, message: "x".repeat(281) });
    expect(tooLong.success).toBe(false);
    if (!tooLong.success) expect(tooLong.errors.message).toMatch(/280/);
  });
});
