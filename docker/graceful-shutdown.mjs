/**
 * Graceful shutdown for a Node HTTP server running as PID 1 in a container.
 *
 * Next.js's own handler exits immediately with code 143 and does not wait for requests
 * that are still being served. This one:
 *   1. stops accepting new connections,
 *   2. lets in-flight requests finish and closes idle keep-alive connections as they free up,
 *   3. exits 0 once everything has drained,
 *   4. gives up after `timeoutMs`, closes whatever is left and exits 1 (so an orchestrator
 *      can tell a forced stop from a clean one).
 *
 * Plain JavaScript on purpose: it runs in the production image without a build step.
 */
export function createShutdown({
  getServers,
  timeoutMs = 10_000,
  exit = process.exit,
  log = console,
  // Called with a callback to run if the event loop empties first. Injectable for tests.
  onLoopEmpty = (callback) => process.once("beforeExit", callback),
}) {
  let started = false;

  return function shutdown(signal) {
    if (started) return;
    started = true;

    const servers = [...getServers()];
    log.log(`[shutdown] ${signal} received, draining ${servers.length} server(s)`);

    const forceTimer = setTimeout(() => {
      log.warn(
        `[shutdown] still busy after ${timeoutMs} ms, closing remaining connections`,
      );
      for (const server of servers) server.closeAllConnections();
      exit(1);
    }, timeoutMs);
    forceTimer.unref();

    // Keep-alive connections only become idle once their current response ends.
    const idleTimer = setInterval(() => {
      for (const server of servers) server.closeIdleConnections();
    }, 100);
    idleTimer.unref();

    // Observed in practice after a request whose body was rejected mid-stream: Node's
    // server keeps counting a connection that no longer has a live socket, so close()
    // never calls back. With no handles left nothing can still be in flight, so exiting is
    // safe; this just makes that path explicit and logged instead of silent.
    onLoopEmpty(() => {
      log.log("[shutdown] event loop empty, nothing left to drain, exiting");
      exit(0);
    });

    let open = servers.length;
    if (open === 0) {
      exit(0);
      return;
    }
    for (const server of servers) {
      server.close(() => {
        open -= 1;
        if (open === 0) {
          clearTimeout(forceTimer);
          clearInterval(idleTimer);
          log.log("[shutdown] drained, exiting");
          exit(0);
        }
      });
      server.closeIdleConnections();
    }
  };
}
