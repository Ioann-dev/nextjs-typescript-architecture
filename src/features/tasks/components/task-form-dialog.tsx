"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { TaskForm } from "@/features/tasks/components/task-form";
import type { Task, TaskInput } from "@/features/tasks/schemas";

export type TaskFormTarget = { mode: "create" } | { mode: "edit"; task: Task };

interface TaskFormDialogProps {
  target: TaskFormTarget;
  onSubmit: (target: TaskFormTarget, values: TaskInput) => Promise<void>;
  onClose: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}

/**
 * Mounted by the parent only while open, and loaded lazily (see TasksWorkspace), so
 * the dialog, React Hook Form and the resolver stay out of the initial bundle.
 */
export default function TaskFormDialog({
  target,
  onSubmit,
  onClose,
  onCloseAutoFocus,
}: TaskFormDialogProps) {
  const editing = target.mode === "edit";

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={editing ? "Edit task" : "New task"}
        description={
          editing
            ? "Update the details and save your changes."
            : "Add a task to the demo list."
        }
        className="max-w-lg"
        {...(onCloseAutoFocus ? { onCloseAutoFocus } : {})}
      >
        <TaskForm
          {...(editing
            ? {
                defaultValues: {
                  title: target.task.title,
                  description: target.task.description,
                  status: target.task.status,
                  priority: target.task.priority,
                },
              }
            : {})}
          submitLabel={editing ? "Save changes" : "Create task"}
          onSubmit={(values) => onSubmit(target, values)}
          onCancel={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}
