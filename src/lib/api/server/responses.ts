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

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Defence in depth against cross-site request forgery. The API has no cookies or
 * sessions, and the JSON content-type requirement already forces a CORS preflight, but
 * browsers say where a request came from, so a clearly cross-site mutation is refused.
 *
 * `Sec-Fetch-Site` is authoritative where sent; `Origin` is the fallback. Requests with
 * neither header (curl, server-to-server, tests) are not browser-initiated and pass.
 * Behind a reverse proxy, make sure the `Host` the app sees matches the public origin.
 */
export function rejectCrossOrigin(request: Request): Response | null {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) {
    return fetchSite === "same-origin" || fetchSite === "none"
      ? null
      : errorResponse(403, "cross_origin", "Cross-origin requests are not allowed.");
  }

  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return errorResponse(403, "cross_origin", "Cross-origin requests are not allowed.");
  }
  return null;
}

/**
 * Wraps a Route Handler with the guards every endpoint needs: refuses cross-site
 * mutations and turns any unexpected exception into a uniform JSON 500. The message is
 * generic on purpose: internal error details must never reach the client.
 */
export function withApiGuards<Args extends unknown[]>(
  handler: (request: Request, ...rest: Args) => Promise<Response>,
): (request: Request, ...rest: Args) => Promise<Response> {
  return async (request, ...rest) => {
    try {
      if (MUTATING_METHODS.has(request.method)) {
        const blocked = rejectCrossOrigin(request);
        if (blocked) return blocked;
      }
      return await handler(request, ...rest);
    } catch (error) {
      console.error("[api] unhandled error", error);
      return errorResponse(500, "internal_error", "An unexpected error occurred.");
    }
  };
}

export type BodyResult = { ok: true; data: unknown } | { ok: false; response: Response };

const tooLarge = (): BodyResult => ({
  ok: false,
  response: errorResponse(413, "payload_too_large", "The request body is too large."),
});

/**
 * Reads the body as a stream and stops as soon as the limit is exceeded. A chunked
 * request has no `Content-Length` to check up front, so counting bytes while reading is
 * what actually bounds memory use; the rest of the body is never buffered.
 */
async function readBoundedText(request: Request): Promise<string | null> {
  if (!request.body) return "";

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let received = 0;
  let text = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  return text + decoder.decode();
}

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

  // Cheap early rejection when the size is declared; the stream check below is what
  // protects against a missing or lying Content-Length.
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return tooLarge();

  const text = await readBoundedText(request);
  if (text === null) return tooLarge();

  try {
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch {
    return {
      ok: false,
      response: errorResponse(400, "invalid_json", "The request body is not valid JSON."),
    };
  }
}
