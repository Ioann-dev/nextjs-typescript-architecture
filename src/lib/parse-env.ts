import type { z } from "zod";

/**
 * Validates an environment-like record against a Zod schema and throws a single,
 * readable error that lists every invalid variable. Variable values are never
 * included in the message, so secrets cannot leak through logs.
 */
export function parseEnv<TSchema extends z.ZodType>(
  schema: TSchema,
  source: Record<string, string | undefined>,
  label: string,
): z.infer<TSchema> {
  const result = schema.safeParse(source);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid ${label} environment configuration:\n${problems}`);
  }

  return result.data;
}
