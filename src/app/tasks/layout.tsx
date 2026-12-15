import type { ReactNode } from "react";

import { QueryProvider } from "@/lib/query/query-provider";

export default function TasksLayout({ children }: { children: ReactNode }) {
  return <QueryProvider>{children}</QueryProvider>;
}
