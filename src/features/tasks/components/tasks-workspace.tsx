"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import {
  useCreateTask,
  useDeleteTask,
  useTasksQuery,
  useUpdateTask,
} from "@/features/tasks/api/hooks";
import { TaskFilters } from "@/features/tasks/components/task-filters";
import type { TaskFormTarget } from "@/features/tasks/components/task-form-dialog";
import { TaskPagination } from "@/features/tasks/components/task-pagination";
import { TaskTable } from "@/features/tasks/components/task-table";
import { TasksSkeleton } from "@/features/tasks/components/tasks-skeleton";
import { hasActiveFilters } from "@/features/tasks/lib/list-params";
import { statusLabels } from "@/features/tasks/lib/labels";
import { useReturnFocus } from "@/features/tasks/lib/use-return-focus";
import { useTaskListParams } from "@/features/tasks/lib/use-task-list-params";
import {
  DEFAULT_TASK_QUERY,
  type Task,
  type TaskInput,
  type TaskStatus,
} from "@/features/tasks/schemas";
import { isApiError } from "@/lib/api";

// Code splitting: dialogs, React Hook Form and the resolver are only needed once the
// user opens a dialog, so they load on demand instead of with the page.
const TaskFormDialog = dynamic(
  () => import("@/features/tasks/components/task-form-dialog"),
);
const DeleteTaskDialog = dynamic(
  () => import("@/features/tasks/components/delete-task-dialog"),
);

interface Notice {
  kind: "success" | "danger";
  text: string;
}

/**
 * State ownership in this component:
 *  - URL (useTaskListParams): search, status, sort, page, page size
 *  - TanStack Query: the task collection and every mutation
 *  - local React state: which dialog is open, and the latest notice
 */
export function TasksWorkspace() {
  const { query, update } = useTaskListParams();
  const tasks = useTasksQuery(query);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [formTarget, setFormTarget] = useState<TaskFormTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const returnFocus = useReturnFocus(resultsRef);

  const data = tasks.data;
  const resolvedPage = data?.page;

  // Deleting the last item of the last page (or a hand-edited URL) can leave the
  // URL pointing past the end; the server clamps, so follow it.
  useEffect(() => {
    if (
      resolvedPage !== undefined &&
      !tasks.isPlaceholderData &&
      resolvedPage !== query.page
    ) {
      update({ page: resolvedPage }, "replace");
    }
  }, [resolvedPage, tasks.isPlaceholderData, query.page, update]);

  async function handleFormSubmit(target: TaskFormTarget, values: TaskInput) {
    if (target.mode === "create") {
      await createTask.mutateAsync(values);
      setNotice({ kind: "success", text: `Task “${values.title}” was created.` });
    } else {
      await updateTask.mutateAsync({ id: target.task.id, patch: values });
      setNotice({ kind: "success", text: `Task “${values.title}” was updated.` });
    }
    setFormTarget(null);
  }

  async function handleDelete(task: Task) {
    await deleteTask.mutateAsync(task.id);
    setNotice({ kind: "success", text: `Task “${task.title}” was deleted.` });
    setDeleteTarget(null);
  }

  // Stable identities (useCallback) let the memoised table rows skip re-rendering.
  const { mutate: changeStatus } = updateTask;
  const handleStatusChange = useCallback(
    (task: Task, status: TaskStatus) => {
      changeStatus(
        { id: task.id, patch: { status } },
        {
          onSuccess: () =>
            setNotice({
              kind: "success",
              text: `“${task.title}” moved to ${statusLabels[status]}.`,
            }),
          onError: (error) =>
            setNotice({
              kind: "danger",
              text: `Could not update “${task.title}”. The change was reverted. ${isApiError(error) ? error.message : ""}`.trim(),
            }),
        },
      );
    },
    [changeStatus],
  );

  const { remember } = returnFocus;
  const openForm = useCallback(
    (target: TaskFormTarget) => {
      remember();
      setFormTarget(target);
    },
    [remember],
  );
  const openEdit = useCallback(
    (task: Task) => openForm({ mode: "edit", task }),
    [openForm],
  );
  const openDelete = useCallback(
    (task: Task) => {
      remember();
      setDeleteTarget(task);
    },
    [remember],
  );

  function clearFilters() {
    update({ q: DEFAULT_TASK_QUERY.q, status: DEFAULT_TASK_QUERY.status });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-muted text-sm">
          {data
            ? data.total === 0
              ? "No tasks found"
              : `Showing ${(data.page - 1) * data.pageSize + 1}–${(data.page - 1) * data.pageSize + data.items.length} of ${data.total} tasks`
            : " "}
          {tasks.isFetching && data ? (
            <Spinner size="sm" className="ml-2 inline" />
          ) : null}
        </p>
        <Button onClick={() => openForm({ mode: "create" })}>New task</Button>
      </div>

      <TaskFilters query={query} onChange={update} />

      {/* Persistent live region: mutation outcomes are announced, not just displayed. */}
      <div aria-live="polite" aria-atomic="true">
        {notice ? (
          <Alert
            variant={notice.kind}
            title={notice.kind === "success" ? "Done" : "Something went wrong"}
          >
            {notice.text}
            <Button
              size="sm"
              variant="ghost"
              className="mt-2"
              onClick={() => setNotice(null)}
            >
              Dismiss
            </Button>
          </Alert>
        ) : null}
      </div>

      <div
        ref={resultsRef}
        tabIndex={-1}
        aria-busy={tasks.isFetching}
        className="outline-none"
      >
        {tasks.isPending ? (
          <TasksSkeleton rows={query.pageSize} />
        ) : tasks.isError && !data ? (
          <Alert variant="danger" title="Tasks could not be loaded">
            {tasks.error.message}
            <Button
              size="sm"
              variant="secondary"
              className="mt-3"
              onClick={() => void tasks.refetch()}
            >
              Try again
            </Button>
          </Alert>
        ) : data && data.total === 0 ? (
          hasActiveFilters(query) ? (
            <EmptyState
              title="No matching tasks"
              description="Nothing matches the current search and filters."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="No tasks yet"
              description="Create your first task to see it appear here."
              action={
                <Button onClick={() => openForm({ mode: "create" })}>New task</Button>
              }
            />
          )
        ) : data ? (
          <div className="space-y-4">
            {tasks.isError ? (
              <Alert variant="warning" title="Could not refresh the list">
                Showing the last loaded results. {tasks.error.message}
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-3"
                  onClick={() => void tasks.refetch()}
                >
                  Try again
                </Button>
              </Alert>
            ) : null}
            <TaskTable
              tasks={data.items}
              onStatusChange={handleStatusChange}
              onEdit={openEdit}
              onDelete={openDelete}
            />
            <TaskPagination
              page={data.page}
              totalPages={data.totalPages}
              onPageChange={(page) => update({ page })}
            />
          </div>
        ) : null}
      </div>

      {formTarget ? (
        <TaskFormDialog
          target={formTarget}
          onSubmit={handleFormSubmit}
          onClose={() => setFormTarget(null)}
          onCloseAutoFocus={returnFocus.restore}
        />
      ) : null}
      {deleteTarget ? (
        <DeleteTaskDialog
          task={deleteTarget}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
          onCloseAutoFocus={returnFocus.restore}
        />
      ) : null}
    </div>
  );
}
