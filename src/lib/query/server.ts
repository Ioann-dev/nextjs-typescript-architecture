import "server-only";

import { cache } from "react";

import { createQueryClient } from "@/lib/query/create-query-client";

/**
 * One QueryClient per server request. React's `cache()` memoises per request, so
 * server components within a request share a client (and its de-duplication) while
 * concurrent requests never see each other's data.
 */
export const getQueryClient = cache(createQueryClient);
