import { vi } from "vitest";

import * as collection from "@/app/api/tasks/route";
import * as item from "@/app/api/tasks/[id]/route";

/**
 * A `fetch` replacement that dispatches to the real Route Handlers in-process.
 * Client code therefore exercises the actual validation and storage rules without
 * a network or a running server.
 */
export function createApiFetch() {
  return vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = new URL(String(input), "http://localhost");
      const request = new Request(url, init);
      const method = request.method;

      if (url.pathname === "/api/tasks") {
        if (method === "GET") return collection.GET(request);
        if (method === "POST") return collection.POST(request);
      }

      const match = /^\/api\/tasks\/([^/]+)$/.exec(url.pathname);
      if (match?.[1]) {
        const context = { params: Promise.resolve({ id: decodeURIComponent(match[1]) }) };
        if (method === "GET") return item.GET(request, context);
        if (method === "PATCH") return item.PATCH(request, context);
        if (method === "DELETE") return item.DELETE(request, context);
      }
      return new Response(null, { status: 404 });
    },
  );
}

export const failingResponse = (status = 500) =>
  Response.json({ error: { code: "boom", message: "Synthetic failure." } }, { status });
