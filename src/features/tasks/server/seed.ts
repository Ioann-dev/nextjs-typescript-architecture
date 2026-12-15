import "server-only";

import type { Task } from "@/features/tasks/schemas";

type Seed = Pick<Task, "title" | "description" | "status" | "priority">;

const seeds: readonly Seed[] = [
  {
    title: "Draft the release checklist",
    description: "List the manual steps before a release.",
    status: "done",
    priority: "high",
  },
  {
    title: "Review accessibility notes",
    description: "Walk through keyboard and screen reader findings.",
    status: "in_progress",
    priority: "high",
  },
  {
    title: "Update the onboarding guide",
    description: "Reflect the new folder structure.",
    status: "todo",
    priority: "medium",
  },
  { title: "Triage open questions", description: "", status: "todo", priority: "low" },
  {
    title: "Refactor the settings module",
    description: "Split the large component into smaller parts.",
    status: "in_progress",
    priority: "medium",
  },
  {
    title: "Write migration notes",
    description: "Document breaking changes for the next version.",
    status: "todo",
    priority: "high",
  },
  {
    title: "Archive stale branches",
    description: "Remove merged branches older than a quarter.",
    status: "done",
    priority: "low",
  },
  {
    title: "Prepare demo data",
    description: "Create a small synthetic dataset for walkthroughs.",
    status: "done",
    priority: "medium",
  },
  {
    title: "Audit unused dependencies",
    description: "Check each package against its imports.",
    status: "todo",
    priority: "medium",
  },
  {
    title: "Improve error messages",
    description: "Make failures actionable for end users.",
    status: "in_progress",
    priority: "high",
  },
  {
    title: "Plan the next iteration",
    description: "Agree on scope and sequencing.",
    status: "todo",
    priority: "medium",
  },
  {
    title: "Document the folder layout",
    description: "Explain responsibilities of each top-level folder.",
    status: "done",
    priority: "low",
  },
  {
    title: "Add keyboard shortcuts help",
    description: "A short reference panel.",
    status: "todo",
    priority: "low",
  },
  {
    title: "Check colour contrast",
    description: "Verify text pairs in both themes.",
    status: "in_progress",
    priority: "medium",
  },
  {
    title: "Tidy the changelog",
    description: "Group entries by type.",
    status: "done",
    priority: "low",
  },
  {
    title: "Evaluate caching options",
    description: "Compare strategies and note trade-offs.",
    status: "todo",
    priority: "high",
  },
  {
    title: "Rename ambiguous helpers",
    description: "Prefer names that describe intent.",
    status: "in_progress",
    priority: "low",
  },
  {
    title: "Collect feedback themes",
    description: "Summarise recurring points from reviews.",
    status: "todo",
    priority: "medium",
  },
];

/** Deterministic synthetic data: fixed ids and timestamps, spaced one day apart. */
export function createSeedTasks(): Task[] {
  const start = Date.UTC(2026, 0, 5, 9, 0, 0);
  return seeds.map((seed, index) => {
    const timestamp = new Date(start + index * 86_400_000).toISOString();
    return {
      id: `task-${String(index + 1).padStart(3, "0")}`,
      ...seed,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  });
}
