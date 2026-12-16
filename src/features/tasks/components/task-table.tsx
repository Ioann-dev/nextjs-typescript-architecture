"use client";

import { memo } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import {
  formatDate,
  priorityBadgeVariant,
  priorityLabels,
  statusLabels,
} from "@/features/tasks/lib/labels";
import { TASK_STATUSES, type Task, type TaskStatus } from "@/features/tasks/schemas";

interface RowProps {
  task: Task;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

/**
 * Memoised: a row re-renders only when its own task changes. TanStack Query keeps
 * unchanged items referentially equal across refetches, and the workspace passes
 * stable callbacks, so opening a dialog or showing a notice does not touch the rows.
 */
const TaskRow = memo(function TaskRow({
  task,
  onStatusChange,
  onEdit,
  onDelete,
}: RowProps) {
  return (
    <TableRow>
      <TableHeaderCell scope="row" className="max-w-xs font-medium whitespace-normal">
        <span className="block">{task.title}</span>
        {task.description ? (
          <span className="text-muted block truncate text-xs font-normal">
            {task.description}
          </span>
        ) : null}
      </TableHeaderCell>
      <TableCell>
        <Select
          label={`Status for ${task.title}`}
          hideLabel
          value={task.status}
          className="min-h-9 min-w-36 py-1"
          onChange={(event) => {
            const next = TASK_STATUSES.find((status) => status === event.target.value);
            if (next) onStatusChange(task, next);
          }}
        >
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {statusLabels[status]}
            </option>
          ))}
        </Select>
      </TableCell>
      <TableCell>
        <Badge variant={priorityBadgeVariant[task.priority]}>
          {priorityLabels[task.priority]}
        </Badge>
      </TableCell>
      <TableCell className="text-muted whitespace-nowrap">
        {formatDate(task.createdAt)}
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-1">
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Edit ${task.title}`}
            onClick={() => onEdit(task)}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Delete ${task.title}`}
            onClick={() => onDelete(task)}
          >
            Delete
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
});

interface TaskTableProps {
  tasks: readonly Task[];
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

export function TaskTable({ tasks, onStatusChange, onEdit, onDelete }: TaskTableProps) {
  // Fixed layout: with automatic sizing, column widths followed the content of the rows on
  // screen, so every page or filter change shifted the columns (measured CLS of about 0.012
  // per navigation). Explicit widths keep the columns still whatever the data.
  return (
    <Table caption="Tasks" className="min-w-[50rem] table-fixed">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Task</TableHeaderCell>
          <TableHeaderCell className="w-44">Status</TableHeaderCell>
          <TableHeaderCell className="w-28">Priority</TableHeaderCell>
          <TableHeaderCell className="w-36">Created</TableHeaderCell>
          <TableHeaderCell className="w-32">
            <span className="sr-only">Actions</span>
          </TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            onStatusChange={onStatusChange}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </TableBody>
    </Table>
  );
}
