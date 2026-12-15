import { z } from "zod";

import {
  errorResponse,
  json,
  noContent,
  readJsonBody,
  validationError,
  withApiGuards,
} from "@/lib/api/server/responses";
import { deleteTask, getTask, updateTask } from "@/features/tasks/server/task-store";
import { taskPatchSchema } from "@/features/tasks/schemas";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const idSchema = z.string().regex(/^[\w-]{1,64}$/);

const notFound = () => errorResponse(404, "not_found", "Task not found.");

// Mutable, per-request data: never cached, never prerendered. Responses also send
// `Cache-Control: no-store` so intermediaries and the browser do not cache them either.
export const dynamic = "force-dynamic";

export const GET = withApiGuards(
  async (_request: Request, { params }: RouteContext): Promise<Response> => {
    const id = idSchema.safeParse((await params).id);
    const task = id.success ? getTask(id.data) : undefined;
    return task ? json(task) : notFound();
  },
);

export const PATCH = withApiGuards(
  async (request: Request, { params }: RouteContext): Promise<Response> => {
    const id = idSchema.safeParse((await params).id);
    if (!id.success) return notFound();

    const body = await readJsonBody(request);
    if (!body.ok) return body.response;

    const parsed = taskPatchSchema.safeParse(body.data);
    if (!parsed.success) return validationError(parsed.error);

    const task = updateTask(id.data, parsed.data);
    return task ? json(task) : notFound();
  },
);

export const DELETE = withApiGuards(
  async (_request: Request, { params }: RouteContext): Promise<Response> => {
    const id = idSchema.safeParse((await params).id);
    return id.success && deleteTask(id.data) ? noContent() : notFound();
  },
);
