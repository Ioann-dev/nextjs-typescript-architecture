import "server-only";

import { z } from "zod";

import { parseEnv } from "@/lib/parse-env";

/**
 * Server-only configuration. The `server-only` import makes the build fail if a
 * Client Component ever imports this module, keeping server values out of the
 * browser bundle.
 */
export const serverEnvSchema = z.object({
  APP_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  return parseEnv(serverEnvSchema, source, "server");
}

export const serverEnv = parseServerEnv(process.env);
