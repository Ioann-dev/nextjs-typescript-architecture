import { json, withApiGuards } from "@/lib/api/server/responses";

// Never cached or prerendered: a cached health check would report a dead server as healthy.
export const dynamic = "force-dynamic";

/**
 * Liveness and readiness probe for containers and load balancers. It answers as soon as the
 * server can handle a request. It deliberately reports nothing else (no version, uptime
 * or environment), so it leaks no information to unauthenticated callers.
 */
export const GET = withApiGuards(async (): Promise<Response> => json({ status: "ok" }));
