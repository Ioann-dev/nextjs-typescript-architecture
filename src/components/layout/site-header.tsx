import Link from "next/link";

import { ThemeToggle } from "@/components/theme/theme-toggle";
import { PrimaryNav } from "@/components/layout/primary-nav";
import { Container } from "@/components/ui/container";
import { clientEnv } from "@/config/env.client";
import { navigation } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="border-border bg-background relative border-b">
      <Container className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
        <Link href="/" className="text-base font-semibold tracking-tight">
          {clientEnv.NEXT_PUBLIC_SITE_NAME}
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <PrimaryNav items={navigation} />
        </div>
      </Container>
    </header>
  );
}
