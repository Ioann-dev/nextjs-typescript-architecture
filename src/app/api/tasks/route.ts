import {
  errorResponse,
  json,
  readJsonBody,
  validationError,
  withApiGuards,
} from "@/lib/api/server/responses";
import {
  createTask,
  listTasks,
  TaskLimitError,
} from "@/features/tasks/server/task-store";
import { taskInputSchema, taskListQuerySchema } from "@/features/tasks/schemas";

// Mutable, per-request data: never cached, never prerendered. Responses also send
// `Cache-Control: no-store` so intermediaries and the browser do not cache them either.
export const dynamic = "force-dynamic";

export const GET = withApiGuards(async (request: Request): Promise<Response> => {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  // The schema falls back to defaults per field, so this parse cannot fail.
  const query = taskListQuerySchema.parse(params);
  return json(listTasks(query));
});

export const POST = withApiGuards(async (request: Request): Promise<Response> => {
  const body = await readJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = taskInputSchema.safeParse(body.data);
  if (!parsed.success) return validationError(parsed.error);

  try {
    return json(createTask(parsed.data), 201);
  } catch (error) {
    if (error instanceof TaskLimitError) {
      return errorResponse(409, "limit_reached", error.message);
    }
    throw error;
  }
});
