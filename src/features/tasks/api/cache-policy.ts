/**
 * Cache timings shared by the server prefetch and the client hooks. Kept in a
 * module without "use client" so the server can import the real values; importing
 * a constant from a client module would give a server file a client reference.
 *
 * The server prefetch and the client hook must agree on `staleTime`: hydrated data
 * is treated as fresh for this long, which is what prevents an immediate duplicate
 * request when the page hydrates.
 */
export const TASK_LIST_STALE_TIME_MS = 15_000;
