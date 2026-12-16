import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LayerList } from "@/features/architecture/components/layer-list";
import { architectureLayers } from "@/features/architecture/data/layers";
import type { ArchitectureLayer } from "@/features/architecture/types";

describe("LayerList", () => {
  it("renders one list item per layer", () => {
    render(<LayerList layers={architectureLayers} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(architectureLayers.length);
  });

  it("shows the name, runtime label and responsibility", () => {
    const layers: ArchitectureLayer[] = [
      {
        id: "x",
        name: "example/",
        path: "src/example",
        responsibility: "Does one thing.",
        runtime: "client",
      },
    ];
    render(<LayerList layers={layers} />);

    expect(screen.getByRole("heading", { name: "example/" })).toBeInTheDocument();
    expect(screen.getByText("Client")).toBeInTheDocument();
    expect(screen.getByText("Does one thing.")).toBeInTheDocument();
  });
});
