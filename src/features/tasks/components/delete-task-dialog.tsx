"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { Task } from "@/features/tasks/schemas";

interface DeleteTaskDialogProps {
  task: Task;
  onConfirm: (task: Task) => Promise<void>;
  onClose: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}

export default function DeleteTaskDialog({
  task,
  onConfirm,
  onClose,
  onCloseAutoFocus,
}: DeleteTaskDialogProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    if (pending) return; // Do not dismiss mid-request; the outcome must be visible.
    setError(null);
    onClose();
  }

  async function confirm() {
    if (pending) return; // Guards against double activation.
    setPending(true);
    setError(null);
    try {
      await onConfirm(task);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "The task could not be deleted.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent
        title="Delete this task?"
        {...(onCloseAutoFocus ? { onCloseAutoFocus } : {})}
        description={`“${task.title}” will be permanently removed from the demo list.`}
        footer={
          <>
            <Button variant="ghost" onClick={close} disabled={pending}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirm} loading={pending}>
              Delete task
            </Button>
          </>
        }
      >
        {error ? (
          <Alert variant="danger" title="Delete failed">
            {error}
          </Alert>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
