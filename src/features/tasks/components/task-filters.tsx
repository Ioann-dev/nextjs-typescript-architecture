"use client";

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { sortOptions, statusLabels } from "@/features/tasks/lib/labels";
import { PAGE_SIZES, TASK_STATUSES, type TaskListQuery } from "@/features/tasks/schemas";
import { useDebouncedCallback } from "@/lib/use-debounced-callback";

export const SEARCH_DEBOUNCE_MS = 300;

interface TaskFiltersProps {
  query: TaskListQuery;
  onChange: (change: Partial<TaskListQuery>, mode?: "push" | "replace") => void;
}

export function TaskFilters({ query, onChange }: TaskFiltersProps) {
  // Local state: keystrokes are transient UI. Only the settled value reaches the URL.
  const [draft, setDraft] = useState(query.q);
  const [seenUrlValue, setSeenUrlValue] = useState(query.q);
  const commitSearch = useDebouncedCallback(
    (value: string) => onChange({ q: value.trim() }, "replace"),
    SEARCH_DEBOUNCE_MS,
  );

  // Back/Forward or "Clear filters" changed the URL: adopt it (render-phase sync).
  if (query.q !== seenUrlValue) {
    setSeenUrlValue(query.q);
    setDraft(query.q);
  }

  const sortValue = `${query.sort}:${query.order}`;

  return (
    <form
      role="search"
      aria-label="Filter tasks"
      onSubmit={(event) => event.preventDefault()}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <Input
        type="search"
        label="Search"
        placeholder="Title or description"
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          commitSearch(event.target.value);
        }}
      />
      <Select
        label="Status"
        value={query.status}
        onChange={(event) =>
          onChange({
            status:
              event.target.value === "all"
                ? "all"
                : (TASK_STATUSES.find((s) => s === event.target.value) ?? "all"),
          })
        }
      >
        <option value="all">All statuses</option>
        {TASK_STATUSES.map((status) => (
          <option key={status} value={status}>
            {statusLabels[status]}
          </option>
        ))}
      </Select>
      <Select
        label="Sort by"
        value={sortValue}
        onChange={(event) => {
          const option = sortOptions.find((item) => item.value === event.target.value);
          if (option) onChange({ sort: option.sort, order: option.order });
        }}
      >
        {sortOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      <Select
        label="Rows per page"
        value={String(query.pageSize)}
        onChange={(event) => {
          const size = PAGE_SIZES.find((item) => String(item) === event.target.value);
          if (size) onChange({ pageSize: size });
        }}
      >
        {PAGE_SIZES.map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
      </Select>
    </form>
  );
}
