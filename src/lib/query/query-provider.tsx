"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { createQueryClient } from "@/lib/query/create-query-client";

/**
 * Mounted only by routes that need server state (see app/tasks/layout.tsx), so
 * the rest of the app ships no TanStack Query code. `useState` gives one client
 * per browser session while avoiding a shared instance across server requests.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
