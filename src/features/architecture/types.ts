export type LayerRuntime = "server" | "client" | "shared";

export interface ArchitectureLayer {
  readonly id: string;
  readonly name: string;
  readonly path: string;
  readonly responsibility: string;
  readonly runtime: LayerRuntime;
}
