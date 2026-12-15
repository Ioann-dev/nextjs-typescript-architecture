"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { priorityLabels, statusLabels } from "@/features/tasks/lib/labels";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  taskInputSchema,
  type TaskInput,
} from "@/features/tasks/schemas";
import { isApiError } from "@/lib/api";

export const EMPTY_TASK: TaskInput = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
};

const FIELD_NAMES = Object.keys(EMPTY_TASK) as (keyof TaskInput)[];

interface TaskFormProps {
  defaultValues?: TaskInput;
  submitLabel: string;
  /** Resolve on success. Reject (ideally with an ApiError) to surface server errors. */
  onSubmit: (values: TaskInput) => Promise<void>;
  onCancel: () => void;
}

/**
 * Client-side validation uses the same Zod schema the server enforces. Server
 * field errors are mapped back onto the matching inputs, and anything that is not
 * field-specific appears in an alert at the top of the form.
 */
export function TaskForm({
  defaultValues = EMPTY_TASK,
  submitLabel,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<TaskInput>({
    resolver: zodResolver(taskInputSchema),
    defaultValues,
    mode: "onTouched",
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      if (!isApiError(error)) {
        setFormError("Something went wrong. Please try again.");
        return;
      }

      let firstMapped: keyof TaskInput | undefined;
      for (const field of FIELD_NAMES) {
        const message = error.fieldErrors?.[field];
        if (message) {
          setError(field, { type: "server", message });
          firstMapped ??= field;
        }
      }
      if (firstMapped) {
        // Same behaviour as client-side validation: land on the first problem.
        setFocus(firstMapped);
      } else {
        setFormError(error.message);
      }
    }
  });

  return (
    <form noValidate onSubmit={submit} className="grid gap-4" aria-label={submitLabel}>
      {formError ? (
        <Alert variant="danger" title="Could not save the task">
          {formError}
        </Alert>
      ) : null}

      <Input
        label="Title"
        required
        autoComplete="off"
        error={errors.title?.message}
        {...register("title")}
      />
      <Textarea
        label="Description"
        hint="Optional. Up to 500 characters."
        rows={3}
        error={errors.description?.message}
        {...register("description")}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Status" error={errors.status?.message} {...register("status")}>
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {statusLabels[status]}
            </option>
          ))}
        </Select>
        <Select
          label="Priority"
          error={errors.priority?.message}
          {...register("priority")}
        >
          {TASK_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {priorityLabels[priority]}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-2 flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
