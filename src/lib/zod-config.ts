import { z } from "zod";

/**
 * Zod 4 compiles object schemas with `new Function()` for speed and probes for that
 * ability on first use. Under a Content-Security-Policy without `'unsafe-eval'` the
 * probe is refused: validation still works through the fallback, but the browser logs a
 * CSP violation each time. Disabling the JIT in the browser avoids the eval attempt, and
 * keeps the policy free of `'unsafe-eval'`. The server keeps the faster path.
 *
 * Import this module (side effect only) from any module that defines schemas used in
 * the browser, before the schemas are first parsed.
 */
z.config({ jitless: typeof window !== "undefined" });
