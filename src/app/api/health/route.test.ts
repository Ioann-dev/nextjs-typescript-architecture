// @vitest-environment node
import { describe, expect, it } from "vitest";

import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  it("reports ok and nothing else", async () => {
    const response = await GET(new Request("http://localhost/api/health"));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" }); // no version, uptime or env
  });

  it("is never cached, so a dead server cannot look healthy", async () => {
    const response = await GET(new Request("http://localhost/api/health"));
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});
