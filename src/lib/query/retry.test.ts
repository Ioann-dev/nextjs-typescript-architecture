import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api";
import { MAX_QUERY_RETRIES, retryDelay, shouldRetryQuery } from "@/lib/query/retry";

const http = (status: number) => new ApiError({ kind: "http", status, message: "x" });

describe("shouldRetryQuery", () => {
  it("retries transient failures up to the limit", () => {
    expect(shouldRetryQuery(0, http(503))).toBe(true);
    expect(
      shouldRetryQuery(
        MAX_QUERY_RETRIES - 1,
        new ApiError({ kind: "network", message: "x" }),
      ),
    ).toBe(true);
    expect(shouldRetryQuery(MAX_QUERY_RETRIES, http(503))).toBe(false);
  });

  it("never retries client errors, cancellations, invalid responses or unknown errors", () => {
    expect(shouldRetryQuery(0, http(404))).toBe(false);
    expect(shouldRetryQuery(0, http(422))).toBe(false);
    expect(shouldRetryQuery(0, new ApiError({ kind: "aborted", message: "x" }))).toBe(
      false,
    );
    expect(
      shouldRetryQuery(0, new ApiError({ kind: "invalid_response", message: "x" })),
    ).toBe(false);
    expect(shouldRetryQuery(0, new Error("boom"))).toBe(false);
  });
});

describe("retryDelay", () => {
  it("backs off exponentially with a cap", () => {
    expect(retryDelay(0)).toBe(500);
    expect(retryDelay(1)).toBe(1000);
    expect(retryDelay(10)).toBe(4000);
  });
});
