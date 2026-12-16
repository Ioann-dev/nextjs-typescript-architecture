import type { ArchitectureLayer, LayerRuntime } from "@/features/architecture/types";

const runtimeLabels: Record<LayerRuntime, string> = {
  server: "Server by default",
  client: "Client",
  shared: "Server or client",
};

interface LayerListProps {
  layers: readonly ArchitectureLayer[];
}

/** Server Component: pure presentation of static data, no interactivity required. */
export function LayerList({ layers }: LayerListProps) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {layers.map((layer) => (
        <li key={layer.id} className="border-border bg-surface rounded-lg border p-5">
          <h3 className="font-mono text-base font-semibold">{layer.name}</h3>
          <p className="text-muted mt-1 text-sm">{runtimeLabels[layer.runtime]}</p>
          <p className="mt-3 text-sm">{layer.responsibility}</p>
        </li>
      ))}
    </ul>
  );
}
