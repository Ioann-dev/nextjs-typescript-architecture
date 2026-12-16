import Link from "next/link";

import { PrimaryNav } from "@/components/layout/primary-nav";
import { Container } from "@/components/ui/container";
import { clientEnv } from "@/config/env.client";
import { navigation } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="border-border bg-background relative border-b">
      <Container className="flex min-h-16 items-center justify-between gap-4">
        <Link href="/" className="text-base font-semibold tracking-tight">
          {clientEnv.NEXT_PUBLIC_SITE_NAME}
        </Link>
        <PrimaryNav items={navigation} />
      </Container>
    </header>
  );
}
