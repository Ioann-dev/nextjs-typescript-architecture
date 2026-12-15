import { z } from "zod";

import "@/lib/zod-config";

export const topics = ["feedback", "question", "bug"] as const;

export const showcaseFormSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters."),
  email: z.email("Enter a valid email address."),
  topic: z.enum(topics, "Choose a topic."),
  message: z
    .string()
    .trim()
    .min(10, "Write at least 10 characters.")
    .max(280, "Keep it under 280 characters."),
  accept: z.literal(true, "You must accept to continue."),
});

export type ShowcaseFormField = keyof z.infer<typeof showcaseFormSchema>;
export type ShowcaseFormErrors = Partial<Record<ShowcaseFormField, string>>;

export type ValidationResult =
  | { success: true }
  | { success: false; errors: ShowcaseFormErrors; firstInvalid: ShowcaseFormField };

const fieldOrder: readonly ShowcaseFormField[] = [
  "name",
  "email",
  "topic",
  "message",
  "accept",
];

/** Pure validation over raw form values, independent of the DOM. */
export function validateShowcaseForm(values: Record<string, unknown>): ValidationResult {
  const result = showcaseFormSchema.safeParse(values);
  if (result.success) return { success: true };

  const errors: ShowcaseFormErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (
      typeof key === "string" &&
      key in showcaseFormSchema.shape &&
      !((key as ShowcaseFormField) in errors)
    ) {
      errors[key as ShowcaseFormField] = issue.message;
    }
  }

  const firstInvalid = fieldOrder.find((field) => errors[field] !== undefined) ?? "name";
  return { success: false, errors, firstInvalid };
}
