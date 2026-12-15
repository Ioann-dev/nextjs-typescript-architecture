import { z } from "zod";

import "@/lib/zod-config";

export type ApiErrorKind =
  /** The server answered with a non-2xx status. */
  | "http"
  /** The request never produced a response (offline, DNS, CORS, connection reset). */
  | "network"
  /** The client-side timeout elapsed first. */
  | "timeout"
  /** The caller cancelled through its AbortSignal. */
  | "aborted"
  /** A 2xx response did not match the expected schema, or was not valid JSON. */
  | "invalid_response";

export type FieldErrors = Record<string, string>;

interface ApiErrorInit {
  kind: ApiErrorKind;
  message: string;
  status?: number;
  code?: string;
  fieldErrors?: FieldErrors;
  cause?: unknown;
}

/** The single error type thrown by the API client. Callers branch on `kind` and `status`. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | undefined;
  readonly code: string | undefined;
  readonly fieldErrors: FieldErrors | undefined;

  constructor({ kind, message, status, code, fieldErrors, cause }: ApiErrorInit) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }

  /** Worth retrying automatically: transient failures, never client mistakes. */
  get retryable(): boolean {
    if (this.kind === "network" || this.kind === "timeout") return true;
    if (this.kind === "http")
      return this.status === 408 || this.status === 429 || (this.status ?? 0) >= 500;
    return false;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

/** Wire format of every error response produced by the demo API. */
export const apiErrorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fieldErrors: z.record(z.string(), z.string()).optional(),
  }),
});
export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;
