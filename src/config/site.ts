export interface NavigationItem {
  readonly href: string;
  readonly label: string;
}

export const navigation: readonly NavigationItem[] = [
  { href: "/", label: "Home" },
  { href: "/architecture", label: "Architecture" },
  { href: "/components", label: "Components" },
];

export const siteDescription =
  "A technical reference for modular, type-safe Next.js App Router architecture.";
