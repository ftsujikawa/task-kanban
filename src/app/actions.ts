"use server";

import { refresh } from "next/cache";
import { createTask, deleteTask, updateTask } from "@/lib/tasks/repository";
import {
  isTaskId,
  parseTaskInput,
  type TaskActionFailure,
  type TaskActionResult,
} from "@/lib/tasks/task";

// These are public POST endpoints, so every argument is treated as untrusted.

export async function addTask(value: unknown): Promise<TaskActionResult> {
  const parsed = parseTaskInput(value);
  if (!parsed.ok) return invalidInput(parsed.fieldErrors);

  try {
    await createTask(parsed.input);
  } catch (error) {
    return unexpectedFailure(error, "タスクを追加できませんでした");
  }

  refresh();
  return { ok: true };
}

export async function editTask(
  id: unknown,
  value: unknown,
): Promise<TaskActionResult> {
  if (!isTaskId(id)) return invalidId();
  const parsed = parseTaskInput(value);
  if (!parsed.ok) return invalidInput(parsed.fieldErrors);

  let isFound: boolean;
  try {
    isFound = await updateTask(id, parsed.input);
  } catch (error) {
    return unexpectedFailure(error, "タスクを保存できませんでした");
  }

  refresh();
  if (!isFound) {
    return {
      ok: false,
      message: "タスクが見つかりません。すでに削除された可能性があります。",
    };
  }
  return { ok: true };
}

/** Deleting a task that is already gone counts as success. */
export async function removeTask(id: unknown): Promise<TaskActionResult> {
  if (!isTaskId(id)) return invalidId();

  try {
    await deleteTask(id);
  } catch (error) {
    return unexpectedFailure(error, "タスクを削除できませんでした");
  }

  refresh();
  return { ok: true };
}

function invalidInput(
  fieldErrors: TaskActionFailure["fieldErrors"],
): TaskActionFailure {
  return { ok: false, message: "入力内容を確認してください。", fieldErrors };
}

function invalidId(): TaskActionFailure {
  return { ok: false, message: "タスクの指定が正しくありません。" };
}

function unexpectedFailure(error: unknown, summary: string): TaskActionFailure {
  console.error("[Tasks]", error);
  return {
    ok: false,
    message: `${summary}。時間をおいてもう一度お試しください。`,
  };
}
