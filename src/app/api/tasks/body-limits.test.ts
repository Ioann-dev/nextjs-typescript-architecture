// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";

import { POST } from "@/app/api/tasks/route";
import { taskSchema } from "@/features/tasks/schemas";
import { resetTaskStore } from "@/features/tasks/server/task-store";

const url = "http://localhost:3000/api/tasks";
const encoder = new TextEncoder();

beforeEach(() => resetTaskStore());

/** A request body streamed in chunks, with no Content-Length, like `Transfer-Encoding: chunked`. */
function chunkedRequest(chunks: Uint8Array[], extraHeaders: Record<string, string> = {}) {
  const state = { pulled: 0, cancelled: false };
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = chunks[state.pulled];
      if (next) {
        state.pulled += 1;
        controller.enqueue(next);
      } else {
        controller.close();
      }
    },
    cancel() {
      state.cancelled = true;
    },
  });
  const request = new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...extraHeaders },
    body,
    // Required by Node's fetch implementation for streaming request bodies.
    duplex: "half",
  } as RequestInit);
  return { request, state };
}

const valid = { title: "Chunked body", description: "", status: "todo", priority: "low" };

describe("request body limits without Content-Length", () => {
  it("stops reading a chunked body once the limit is passed, instead of buffering it all", async () => {
    const chunk = new Uint8Array(1000).fill(97);
    const { request, state } = chunkedRequest(Array.from({ length: 5000 }, () => chunk)); // 5 MB offered

    const response = await POST(request);

    expect(response.status).toBe(413);
    expect(state.cancelled).toBe(true);
    expect(state.pulled).toBeLessThan(50); // ~10 kB limit, not 5 MB
  });

  it("is not fooled by a Content-Length that understates the body", async () => {
    const chunk = new Uint8Array(2000).fill(97);
    const { request } = chunkedRequest(
      Array.from({ length: 20 }, () => chunk),
      { "Content-Length": "100" },
    );

    expect((await POST(request)).status).toBe(413);
  });

  it("accepts a valid body that arrives in many small chunks", async () => {
    const bytes = encoder.encode(JSON.stringify(valid));
    const chunks = Array.from(bytes, (byte) => new Uint8Array([byte])); // one byte per chunk
    const { request } = chunkedRequest(chunks);

    const response = await POST(request);

    expect(response.status).toBe(201);
    expect(taskSchema.parse(await response.json()).title).toBe("Chunked body");
  });

  it("decodes multi-byte characters that are split across chunk boundaries", async () => {
    const bytes = encoder.encode(
      JSON.stringify({ ...valid, title: "Zażółć gęślą jaźń 🚀 done" }),
    );
    const middle = bytes.indexOf(0xc5) + 1; // split inside a two-byte sequence
    const { request } = chunkedRequest([bytes.slice(0, middle), bytes.slice(middle)]);

    const response = await POST(request);

    expect(response.status).toBe(201);
    expect(taskSchema.parse(await response.json()).title).toBe(
      "Zażółć gęślą jaźń 🚀 done",
    );
  });

  it("treats an empty body as invalid JSON, not a crash", async () => {
    const request = new Request(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    expect((await POST(request)).status).toBe(400);
  });

  it("accepts a body exactly at the limit and rejects one byte over", async () => {
    const pad = (size: number) => {
      const base = JSON.stringify({ ...valid, description: "" }).length;
      return JSON.stringify({ ...valid, description: "x".repeat(size - base) });
    };
    // 10_000 is also the description's own cap (500), so the validation layer answers 422 for
    // both sizes; what matters here is that the *size* layer lets the first through (not 413).
    const atLimit = chunkedRequest([encoder.encode(pad(10_000))]);
    const overLimit = chunkedRequest([encoder.encode(pad(10_001))]);

    expect((await POST(atLimit.request)).status).toBe(422);
    expect((await POST(overLimit.request)).status).toBe(413);
  });
});
