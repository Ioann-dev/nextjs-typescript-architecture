type ClassValue = string | false | null | undefined;

/** Joins truthy class names. Intentionally minimal; no dependency required yet. */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(" ");
}
