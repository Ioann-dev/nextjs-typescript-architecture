import "server-only";

import type { ZodError } from "zod";

import type { ApiErrorBody, FieldErrors } from "@/lib/api/errors";

const MAX_BODY_BYTES = 10_000;

export function json<T>(data: T, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function noContent(): Response {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  fieldErrors?: FieldErrors,
): Response {
  const body: ApiErrorBody = {
    error: { code, message, ...(fieldErrors ? { fieldErrors } : {}) },
  };
  return json(body, status);
}

/** Collapses Zod issues into one message per top-level field, keyed by field name. */
export function toFieldErrors(error: ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_form");
    fieldErrors[key] ??= issue.message;
  }
  return fieldErrors;
}

export function validationError(error: ZodError): Response {
  return errorResponse(
    422,
    "validation_error",
    "The request contains invalid data.",
    toFieldErrors(error),
  );
}

export type BodyResult = { ok: true; data: unknown } | { ok: false; response: Response };

/** Reads a bounded JSON body, rejecting wrong content types, oversize and malformed input. */
export async function readJsonBody(request: Request): Promise<BodyResult> {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return {
      ok: false,
      response: errorResponse(
        415,
        "unsupported_media_type",
        "Content-Type must be application/json.",
      ),
    };
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
    return {
      ok: false,
      response: errorResponse(413, "payload_too_large", "The request body is too large."),
    };
  }

  try {
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch {
    return {
      ok: false,
      response: errorResponse(400, "invalid_json", "The request body is not valid JSON."),
    };
  }
}
