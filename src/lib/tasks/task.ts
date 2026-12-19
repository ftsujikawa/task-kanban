import { z } from "zod";
import { Constants, type Database } from "@/lib/supabase/database.types";

export type Task = Database["public"]["Tables"]["tasks"]["Row"];
export type TaskStatus = Task["status"];

export const TASK_STATUSES = Constants.public.Enums.task_status;

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "Todo",
  in_progress: "In Progress",
  done: "Done",
};

// Keep in sync with the check constraints on the tasks table.
const TITLE_MAX_LENGTH = 100;
const DESCRIPTION_MAX_LENGTH = 1000;

const TITLE_REQUIRED = "タイトルを入力してください。";

/** Counts code points like Postgres does, so an emoji is not counted twice. */
function isWithin(maxLength: number): (value: string) => boolean {
  return (value) => Array.from(value).length <= maxLength;
}

const taskStatusSchema = z.enum(TASK_STATUSES, {
  error: "ステータスを選択してください。",
});

const taskInputSchema = z.object({
  title: z
    .string({ error: TITLE_REQUIRED })
    .trim()
    .min(1, { error: TITLE_REQUIRED })
    .refine(isWithin(TITLE_MAX_LENGTH), {
      error: `タイトルは${TITLE_MAX_LENGTH}文字以内で入力してください。`,
    }),
  description: z
    .string({ error: "説明を文字で入力してください。" })
    .trim()
    .refine(isWithin(DESCRIPTION_MAX_LENGTH), {
      error: `説明は${DESCRIPTION_MAX_LENGTH}文字以内で入力してください。`,
    }),
  status: taskStatusSchema,
});

const taskIdSchema = z.guid();

export type TaskInput = z.infer<typeof taskInputSchema>;
export type TaskFieldErrors = Partial<Record<keyof TaskInput, string>>;

export type TaskActionFailure = {
  ok: false;
  message: string;
  fieldErrors?: TaskFieldErrors;
};
export type TaskActionResult = { ok: true } | TaskActionFailure;

export type ParsedTaskInput =
  | { ok: true; input: TaskInput }
  | { ok: false; fieldErrors: TaskFieldErrors };

export function parseTaskInput(value: unknown): ParsedTaskInput {
  const result = taskInputSchema.safeParse(value);
  if (result.success) return { ok: true, input: result.data };

  const { fieldErrors } = z.flattenError(result.error);
  return {
    ok: false,
    fieldErrors: Object.fromEntries(
      Object.entries(fieldErrors).map(([name, messages]) => [
        name,
        messages[0],
      ]),
    ),
  };
}

export function isTaskStatus(value: unknown): value is TaskStatus {
  return taskStatusSchema.safeParse(value).success;
}

export function isTaskId(value: unknown): value is string {
  return taskIdSchema.safeParse(value).success;
}
