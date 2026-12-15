"use client";

import { Dialog, DialogContent } from "@/components/ui";
import { TaskForm } from "@/features/tasks/components/task-form";
import type { Task, TaskInput } from "@/features/tasks/schemas";

export type TaskFormTarget = { mode: "create" } | { mode: "edit"; task: Task };

interface TaskFormDialogProps {
  target: TaskFormTarget | null;
  onSubmit: (target: TaskFormTarget, values: TaskInput) => Promise<void>;
  onClose: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}

export function TaskFormDialog({
  target,
  onSubmit,
  onClose,
  onCloseAutoFocus,
}: TaskFormDialogProps) {
  const editing = target?.mode === "edit";

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      {target ? (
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
            // Remounting per task guarantees fresh defaults and cleared errors.
            key={editing ? target.task.id : "create"}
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
      ) : null}
    </Dialog>
  );
}
