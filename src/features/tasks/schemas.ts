import { z } from "zod";

import "@/lib/zod-config";

/**
 * Shared contract for the tasks feature. This module is browser-safe and is
 * imported by the API client, the forms and the Route Handlers, so a rule is
 * defined once and enforced on both sides of the network.
 */

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const TASK_PRIORITIES = ["low", "medium", "high"] as const;
export const TASK_SORT_FIELDS = ["createdAt", "title", "priority", "status"] as const;
export const PAGE_SIZES = [5, 10, 20] as const;

export const taskStatusSchema = z.enum(TASK_STATUSES);
export const taskPrioritySchema = z.enum(TASK_PRIORITIES);

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type TaskSortField = (typeof TASK_SORT_FIELDS)[number];
export type SortOrder = "asc" | "desc";

export const taskSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Task = z.infer<typeof taskSchema>;

/** Payload for creating a task; also the form's validation schema. */
export const taskInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(120, "Title must be 120 characters or fewer."),
  description: z.string().trim().max(500, "Description must be 500 characters or fewer."),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
});
export type TaskInput = z.infer<typeof taskInputSchema>;

/** Partial update. At least one field is required so an empty PATCH is rejected. */
export const taskPatchSchema = taskInputSchema
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "Provide at least one field to update.",
  );
export type TaskPatch = z.infer<typeof taskPatchSchema>;

const firstValue = (value: unknown): unknown => (Array.isArray(value) ? value[0] : value);

export const DEFAULT_TASK_QUERY = {
  q: "",
  status: "all",
  sort: "createdAt",
  order: "desc",
  page: 1,
  pageSize: 5,
} as const;

/**
 * Query-string contract for listing tasks. Every field falls back to its default
 * on invalid input, so a hand-edited URL degrades gracefully instead of failing.
 */
export const taskListQuerySchema = z.object({
  q: z.preprocess(firstValue, z.string().trim().max(100)).catch(DEFAULT_TASK_QUERY.q),
  status: z
    .preprocess(firstValue, z.enum(["all", ...TASK_STATUSES]))
    .catch(DEFAULT_TASK_QUERY.status),
  sort: z.preprocess(firstValue, z.enum(TASK_SORT_FIELDS)).catch(DEFAULT_TASK_QUERY.sort),
  order: z
    .preprocess(firstValue, z.enum(["asc", "desc"]))
    .catch(DEFAULT_TASK_QUERY.order),
  page: z
    .preprocess(firstValue, z.coerce.number().int().min(1).max(10_000))
    .catch(DEFAULT_TASK_QUERY.page),
  pageSize: z
    .preprocess(
      firstValue,
      z.coerce
        .number()
        .refine((n): n is (typeof PAGE_SIZES)[number] =>
          (PAGE_SIZES as readonly number[]).includes(n),
        ),
    )
    .catch(DEFAULT_TASK_QUERY.pageSize),
});
export type TaskListQuery = {
  q: string;
  status: "all" | TaskStatus;
  sort: TaskSortField;
  order: SortOrder;
  page: number;
  pageSize: number;
};

export const taskListResponseSchema = z.object({
  items: z.array(taskSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(1),
});
export type TaskListResponse = z.infer<typeof taskListResponseSchema>;
