import type { BadgeVariant } from "@/components/ui/badge";
import type { TaskPriority, TaskSortField, TaskStatus } from "@/features/tasks/schemas";

export const statusLabels: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

export const priorityLabels: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const priorityBadgeVariant: Record<TaskPriority, BadgeVariant> = {
  low: "neutral",
  medium: "info",
  high: "warning",
};

export interface SortOption {
  readonly value: string;
  readonly label: string;
  readonly sort: TaskSortField;
  readonly order: "asc" | "desc";
}

export const sortOptions: readonly SortOption[] = [
  { value: "createdAt:desc", label: "Newest first", sort: "createdAt", order: "desc" },
  { value: "createdAt:asc", label: "Oldest first", sort: "createdAt", order: "asc" },
  { value: "title:asc", label: "Title A–Z", sort: "title", order: "asc" },
  { value: "title:desc", label: "Title Z–A", sort: "title", order: "desc" },
  {
    value: "priority:desc",
    label: "Priority high to low",
    sort: "priority",
    order: "desc",
  },
  {
    value: "priority:asc",
    label: "Priority low to high",
    sort: "priority",
    order: "asc",
  },
  { value: "status:asc", label: "Status (to do first)", sort: "status", order: "asc" },
];

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});
export const formatDate = (iso: string): string => dateFormat.format(new Date(iso));
