import type { z } from "zod";

import { ApiError, apiErrorBodySchema } from "@/lib/api/errors";

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
export type QueryParams = Record<string, string | number | boolean | undefined>;

export interface ApiClientOptions {
  /** Absolute URL or root-relative path prefix, e.g. "/api". */
  baseUrl: string;
  /** Per-request timeout. Defaults to 10 seconds. */
  timeoutMs?: number;
  /** Injectable for tests. Resolved lazily so global stubs are respected. */
  fetch?: typeof fetch;
}

export interface RequestOptions<TSchema extends z.ZodType> {
  method?: HttpMethod;
  path: string;
  query?: QueryParams;
  body?: unknown;
  /** Response body is validated against this at runtime; the result type is inferred from it. */
  schema: TSchema;
  signal?: AbortSignal | undefined;
}

export type VoidRequestOptions = Omit<RequestOptions<z.ZodType>, "schema">;

const DEFAULT_TIMEOUT_MS = 10_000;

export function buildUrl(baseUrl: string, path: string, query?: QueryParams): string {
  const base = baseUrl.replace(/\/+$/, "");
  const suffix = path.startsWith("/") ? path : `/${path}`;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }
  const search = params.toString();
  return `${base}${suffix}${search ? `?${search}` : ""}`;
}

export interface ApiClient {
  request<TSchema extends z.ZodType>(
    options: RequestOptions<TSchema>,
  ): Promise<z.infer<TSchema>>;
  /** For endpoints that reply 204 No Content. */
  requestVoid(options: VoidRequestOptions): Promise<void>;
}

export function createApiClient({
  baseUrl,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fetch: fetchImpl,
}: ApiClientOptions): ApiClient {
  async function send(options: VoidRequestOptions): Promise<Response> {
    const { method = "GET", path, query, body, signal } = options;

    if (signal?.aborted) {
      throw new ApiError({ kind: "aborted", message: "The request was cancelled." });
    }

    // One controller merges the caller's signal and our timeout, while still
    // letting us tell the two causes apart afterwards.
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const onCallerAbort = () => controller.abort();
    signal?.addEventListener("abort", onCallerAbort, { once: true });

    const headers: Record<string, string> = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";

    try {
      const doFetch = fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
      return await doFetch(buildUrl(baseUrl, path, query), {
        method,
        headers,
        body: body === undefined ? null : JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (cause) {
      if (timedOut) {
        throw new ApiError({
          kind: "timeout",
          message: `The request timed out after ${timeoutMs} ms.`,
          cause,
        });
      }
      if (signal?.aborted) {
        throw new ApiError({
          kind: "aborted",
          message: "The request was cancelled.",
          cause,
        });
      }
      throw new ApiError({
        kind: "network",
        message: "Unable to reach the server. Check your connection and try again.",
        cause,
      });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onCallerAbort);
    }
  }

  async function toHttpError(response: Response): Promise<ApiError> {
    let parsed: ReturnType<typeof apiErrorBodySchema.safeParse> | undefined;
    try {
      parsed = apiErrorBodySchema.safeParse(await response.json());
    } catch {
      parsed = undefined;
    }

    if (parsed?.success) {
      const { code, message, fieldErrors } = parsed.data.error;
      return new ApiError({
        kind: "http",
        status: response.status,
        code,
        message,
        ...(fieldErrors ? { fieldErrors } : {}),
      });
    }
    return new ApiError({
      kind: "http",
      status: response.status,
      message: `The server responded with status ${response.status}.`,
    });
  }

  return {
    async request({ schema, ...options }) {
      const response = await send(options);
      if (!response.ok) throw await toHttpError(response);

      let json: unknown;
      try {
        json = await response.json();
      } catch (cause) {
        throw new ApiError({
          kind: "invalid_response",
          status: response.status,
          message: "The server returned a response that is not valid JSON.",
          cause,
        });
      }

      const result = schema.safeParse(json);
      if (!result.success) {
        throw new ApiError({
          kind: "invalid_response",
          status: response.status,
          message: "The server response did not match the expected format.",
          cause: result.error,
        });
      }
      return result.data;
    },

    async requestVoid(options) {
      const response = await send(options);
      if (!response.ok) throw await toHttpError(response);
    },
  };
}
