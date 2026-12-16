/**
 * Whether a navigation target should be marked as the current page.
 * The root only matches exactly; other targets also match nested routes.
 */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
