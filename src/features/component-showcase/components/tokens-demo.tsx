const colorTokens = [
  "background",
  "surface",
  "surface-subtle",
  "foreground",
  "muted",
  "border-strong",
  "accent",
  "accent-subtle",
  "success",
  "warning",
  "danger",
  "info",
] as const;

const typeScale = [
  { name: "text-xs", className: "text-xs" },
  { name: "text-sm", className: "text-sm" },
  { name: "text-base", className: "text-base" },
  { name: "text-lg", className: "text-lg" },
  { name: "text-xl", className: "text-xl" },
  { name: "text-2xl", className: "text-2xl" },
  { name: "text-3xl", className: "text-3xl" },
] as const;

const spacing = [1, 2, 3, 4, 6, 8, 12] as const;

export function TokensDemo() {
  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-3 font-semibold">Semantic colours</h3>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {colorTokens.map((token) => (
            <li key={token} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="border-border size-10 shrink-0 rounded-md border"
                style={{ backgroundColor: `var(--${token})` }}
              />
              <code className="text-xs break-all">--{token}</code>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="mb-3 font-semibold">Type scale</h3>
          <ul className="space-y-2">
            {typeScale.map((step) => (
              <li key={step.name} className="flex items-baseline gap-4">
                <code className="text-muted w-16 shrink-0 text-xs">{step.name}</code>
                <span className={step.className}>The quick brown fox</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-8">
          <div>
            <h3 className="mb-3 font-semibold">Spacing (4px base)</h3>
            <ul className="space-y-1.5">
              {spacing.map((step) => (
                <li key={step} className="flex items-center gap-3">
                  <code className="text-muted w-10 shrink-0 text-xs">{step}</code>
                  <span
                    aria-hidden="true"
                    className="bg-accent h-3 rounded-sm"
                    style={{ width: `calc(var(--spacing) * ${step})` }}
                  />
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-semibold">Radius and elevation</h3>
            <ul className="flex flex-wrap gap-4">
              {(
                [
                  ["rounded-sm", "shadow-sm"],
                  ["rounded-md", "shadow-md"],
                  ["rounded-lg", "shadow-lg"],
                ] as const
              ).map(([radius, shadow]) => (
                <li
                  key={radius}
                  className={`bg-surface border-border flex size-20 items-center justify-center border text-center text-xs ${radius} ${shadow}`}
                >
                  {radius.replace("rounded-", "")}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
