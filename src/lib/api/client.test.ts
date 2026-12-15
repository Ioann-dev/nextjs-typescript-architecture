// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { buildUrl, createApiClient } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

const itemSchema = z.object({ id: z.number(), name: z.string() });

function client(fetchImpl: typeof fetch, timeoutMs = 1000) {
  return createApiClient({ baseUrl: "/api/", timeoutMs, fetch: fetchImpl });
}

const ok = (body: unknown, status = 200) =>
  Promise.resolve(Response.json(body, { status }));

async function caught(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the request to fail");
}

afterEach(() => {
  vi.useRealTimers();
});

describe("buildUrl", () => {
  it("joins base and path without duplicate slashes", () => {
    expect(buildUrl("/api/", "/tasks")).toBe("/api/tasks");
    expect(buildUrl("/api", "tasks")).toBe("/api/tasks");
  });

  it("serialises query values and omits undefined", () => {
    expect(
      buildUrl("/api", "/tasks", { q: "a b", page: 2, status: undefined, done: false }),
    ).toBe("/api/tasks?q=a+b&page=2&done=false");
  });
});

describe("createApiClient: success", () => {
  it("returns data validated and typed by the schema", async () => {
    const fetchMock = vi.fn(() => ok({ id: 1, name: "one" }));
    const result = await client(fetchMock).request({
      path: "/items/1",
      schema: itemSchema,
    });

    expect(result).toEqual({ id: 1, name: "one" });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/items/1",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("sends a JSON body with the right headers", async () => {
    const fetchMock = vi.fn<typeof fetch>(() => ok({ id: 2, name: "x" }, 201));
    await client(fetchMock).request({
      method: "POST",
      path: "/items",
      body: { name: "x" },
      schema: itemSchema,
    });

    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.body).toBe('{"name":"x"}');
    expect(init?.headers).toMatchObject({
      "Content-Type": "application/json",
      Accept: "application/json",
    });
  });

  it("resolves requestVoid for 204 responses", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    await expect(
      client(fetchMock).requestVoid({ method: "DELETE", path: "/items/1" }),
    ).resolves.toBeUndefined();
  });
});

describe("createApiClient: HTTP errors", () => {
  it("maps a structured error body including field errors", async () => {
    const body = {
      error: {
        code: "validation_error",
        message: "Bad data",
        fieldErrors: { name: "Too short" },
      },
    };
    const error = await caught(
      client(() => ok(body, 422)).request({ path: "/x", schema: itemSchema }),
    );

    expect(error).toMatchObject({
      kind: "http",
      status: 422,
      code: "validation_error",
      message: "Bad data",
      fieldErrors: { name: "Too short" },
      retryable: false,
    });
  });

  it("falls back to a generic message when the error body is not the expected shape", async () => {
    const fetchMock = () =>
      Promise.resolve(new Response("<html>oops</html>", { status: 502 }));
    const error = await caught(
      client(fetchMock).request({ path: "/x", schema: itemSchema }),
    );

    expect(error).toMatchObject({ kind: "http", status: 502 });
    expect(error.message).toMatch(/502/);
    expect(error.code).toBeUndefined();
  });

  it.each([
    [404, false],
    [422, false],
    [408, true],
    [429, true],
    [500, true],
    [503, true],
  ])("marks status %i retryable=%s", async (status, retryable) => {
    const error = await caught(
      client(() => ok({}, status)).request({ path: "/x", schema: itemSchema }),
    );
    expect(error.retryable).toBe(retryable);
  });

  it("throws for requestVoid failures", async () => {
    const error = await caught(
      client(() =>
        ok({ error: { code: "not_found", message: "Gone" } }, 404),
      ).requestVoid({ path: "/x" }),
    );
    expect(error).toMatchObject({ kind: "http", status: 404, code: "not_found" });
  });
});

describe("createApiClient: invalid responses", () => {
  it("rejects a 2xx body that violates the schema", async () => {
    const error = await caught(
      client(() => ok({ id: "not-a-number", name: "x" })).request({
        path: "/x",
        schema: itemSchema,
      }),
    );
    expect(error).toMatchObject({
      kind: "invalid_response",
      status: 200,
      retryable: false,
    });
    expect(error.cause).toBeInstanceOf(z.ZodError);
  });

  it("rejects a 2xx body that is not JSON", async () => {
    const fetchMock = () => Promise.resolve(new Response("not json", { status: 200 }));
    const error = await caught(
      client(fetchMock).request({ path: "/x", schema: itemSchema }),
    );
    expect(error.kind).toBe("invalid_response");
  });
});

describe("createApiClient: network, timeout and cancellation", () => {
  it("wraps a rejected fetch as a retryable network error", async () => {
    const fetchMock = () => Promise.reject(new TypeError("Failed to fetch"));
    const error = await caught(
      client(fetchMock).request({ path: "/x", schema: itemSchema }),
    );

    expect(error).toMatchObject({ kind: "network", retryable: true });
    expect(error.cause).toBeInstanceOf(TypeError);
  });

  /** A fetch that never answers but honours its abort signal, like the real one. */
  const hangingFetch: typeof fetch = (_input, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () =>
        reject(new DOMException("Aborted", "AbortError")),
      );
    });

  it("times out when the server is too slow", async () => {
    vi.useFakeTimers();
    const pending = caught(
      client(hangingFetch, 50).request({ path: "/x", schema: itemSchema }),
    );
    await vi.advanceTimersByTimeAsync(50);

    const error = await pending;
    expect(error).toMatchObject({ kind: "timeout", retryable: true });
  });

  it("reports caller cancellation as aborted, not as a network failure", async () => {
    const controller = new AbortController();
    const pending = caught(
      client(hangingFetch).request({
        path: "/x",
        schema: itemSchema,
        signal: controller.signal,
      }),
    );
    controller.abort();

    const error = await pending;
    expect(error).toMatchObject({ kind: "aborted", retryable: false });
  });

  it("does not call fetch when the signal is already aborted", async () => {
    const fetchMock = vi.fn(() => ok({}));
    const controller = new AbortController();
    controller.abort();

    const error = await caught(
      client(fetchMock).request({
        path: "/x",
        schema: itemSchema,
        signal: controller.signal,
      }),
    );
    expect(error.kind).toBe("aborted");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("clears its timer after a successful response", async () => {
    vi.useFakeTimers();
    await client(() => ok({ id: 1, name: "a" })).request({
      path: "/x",
      schema: itemSchema,
    });
    expect(vi.getTimerCount()).toBe(0);
  });
});
