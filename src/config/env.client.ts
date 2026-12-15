import { z } from "zod";

import "@/lib/zod-config";

import { parseEnv } from "@/lib/parse-env";

/**
 * Public configuration. Every variable here is inlined into the client bundle at
 * build time, so it must never contain secrets. Safe to import from any module.
 */
export const clientEnvSchema = z.object({
  NEXT_PUBLIC_SITE_NAME: z
    .string()
    .trim()
    .min(1)
    .default("Next.js TypeScript Architecture"),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  /** Root-relative path (same origin, the default) or an absolute http(s) URL. */
  NEXT_PUBLIC_API_BASE_URL: z
    .string()
    .trim()
    .refine((value) => value.startsWith("/") || /^https?:\/\//.test(value), {
      message: "Must start with / or be an http(s) URL.",
    })
    .default("/api"),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

export function parseClientEnv(source: Record<string, string | undefined>): ClientEnv {
  return parseEnv(clientEnvSchema, source, "public (client)");
}

// Next.js only inlines `process.env.NEXT_PUBLIC_*` when accessed by its literal
// name, so each variable is read explicitly instead of passing `process.env`.
export const clientEnv = parseClientEnv({
  NEXT_PUBLIC_SITE_NAME: process.env.NEXT_PUBLIC_SITE_NAME,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
});
