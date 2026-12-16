import http from "node:http";

import { describe, expect, it, vi } from "vitest";

import { createShutdown } from "./graceful-shutdown.mjs";

const silent = { log: () => undefined, warn: () => undefined };

function listen(handler) {
  const server = http.createServer(handler);
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}
const urlOf = (server) => `http://127.0.0.1:${server.address().port}`;
const exited = () => {
  let resolve;
  const promise = new Promise((r) => (resolve = r));
  return { exit: vi.fn((code) => resolve(code)), promise };
};

describe("createShutdown", () => {
  it("lets an in-flight request finish, then exits 0", async () => {
    let release;
    const gate = new Promise((r) => (release = r));
    const server = await listen(async (_req, res) => {
      await gate;
      res.end("done");
    });
    const { exit, promise } = exited();
    const shutdown = createShutdown({ getServers: () => [server], exit, log: silent });

    const response = fetch(urlOf(server)); // in flight, held by the gate
    await new Promise((r) => setTimeout(r, 50));
    shutdown("SIGTERM");
    await new Promise((r) => setTimeout(r, 150));
    expect(exit).not.toHaveBeenCalled(); // still draining, not cut off

    release();
    expect(await (await response).text()).toBe("done");
    expect(await promise).toBe(0);
  });

  it("stops accepting new connections once shutdown has begun", async () => {
    let release;
    const gate = new Promise((r) => (release = r));
    const server = await listen(async (_req, res) => {
      await gate;
      res.end("ok");
    });
    const url = urlOf(server); // address() is null once the server stops listening
    const { exit, promise } = exited();
    const first = fetch(url);
    await new Promise((r) => setTimeout(r, 50));
    createShutdown({ getServers: () => [server], exit, log: silent })("SIGTERM");

    await expect(fetch(url, { signal: AbortSignal.timeout(1000) })).rejects.toThrow();
    release();
    await first;
    expect(await promise).toBe(0);
  });

  it("closes idle keep-alive connections so it can exit promptly", async () => {
    const server = await listen((_req, res) => res.end("hi"));
    const agent = new http.Agent({ keepAlive: true });
    await new Promise((resolve) =>
      http.get(urlOf(server), { agent }, (res) => res.resume().on("end", resolve)),
    );
    const { exit, promise } = exited();

    createShutdown({ getServers: () => [server], exit, log: silent })("SIGTERM");

    expect(await promise).toBe(0);
    agent.destroy();
  });

  it("gives up after the timeout, closes what is left and exits 1", async () => {
    const server = await listen(() => {
      /* never responds */
    });
    const { exit, promise } = exited();
    const request = fetch(urlOf(server)).catch(() => "closed");
    await new Promise((r) => setTimeout(r, 50));

    createShutdown({ getServers: () => [server], timeoutMs: 200, exit, log: silent })(
      "SIGTERM",
    );

    expect(await promise).toBe(1);
    expect(await request).toBe("closed");
  });

  it("exits 0 if the event loop empties before close() calls back", () => {
    const exit = vi.fn();
    let whenEmpty = () => undefined;
    const stuck = {
      close: () => undefined,
      closeIdleConnections: () => undefined,
      closeAllConnections: () => undefined,
    };
    createShutdown({
      getServers: () => [stuck],
      exit,
      log: silent,
      onLoopEmpty: (cb) => (whenEmpty = cb),
    })("SIGTERM");

    expect(exit).not.toHaveBeenCalled();
    whenEmpty(); // Node reports an empty loop
    expect(exit).toHaveBeenCalledWith(0);
  });

  it("exits 0 immediately when there are no servers, and ignores repeated signals", () => {
    const exit = vi.fn();
    const shutdown = createShutdown({ getServers: () => [], exit, log: silent });
    shutdown("SIGTERM");
    shutdown("SIGINT");
    expect(exit).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(0);
  });
});
