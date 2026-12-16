// Container entrypoint: starts the Next.js standalone server with graceful shutdown.
import http from "node:http";

import { createShutdown } from "./graceful-shutdown.mjs";

// Next creates its HTTP server internally and does not expose it, so record it here.
const servers = new Set();
const createServer = http.createServer;
http.createServer = function (...args) {
  const server = createServer.apply(this, args);
  servers.add(server);
  return server;
};

// Hand signal handling to us; Next's handler would exit(143) without draining.
process.env.NEXT_MANUAL_SIG_HANDLE = "1";

const shutdown = createShutdown({
  getServers: () => servers,
  timeoutMs: Number(process.env.SHUTDOWN_TIMEOUT_MS ?? 10_000),
});
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

await import("./server.js");
