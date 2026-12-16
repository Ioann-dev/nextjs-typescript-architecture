const rules = [
  "Components are Server Components unless they need state, effects or browser APIs.",
  'Client Components declare "use client" and are kept small, close to the leaves of the tree.',
  "Server-only modules import `server-only`, so misuse fails at build time.",
  "Public configuration lives in a separate module from server configuration.",
] as const;

export function BoundaryRules() {
  return (
    <ol className="list-decimal space-y-2 pl-5">
      {rules.map((rule) => (
        <li key={rule}>{rule}</li>
      ))}
    </ol>
  );
}
