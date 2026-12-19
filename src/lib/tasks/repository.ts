import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { TaskPlace } from "@/lib/tasks/order";
import type { Task, TaskChanges, TaskInput } from "@/lib/tasks/task";

function connect(): SupabaseClient<Database> {
  return createSupabaseClient();
}

function tasksTable() {
  return connect().from("tasks");
}

/** In the order of the board. New tasks come last. */
export async function listTasks(): Promise<Task[]> {
  const { data, error } = await tasksTable()
    .select("*")
    .order("position");

  if (error) {
    throw new Error(`Failed to list tasks: ${error.message}`, { cause: error });
  }
  return data;
}

export async function createTask(input: TaskInput): Promise<void> {
  const { error } = await tasksTable().insert(input);

  if (error) {
    throw new Error(`Failed to create a task: ${error.message}`, {
      cause: error,
    });
  }
}

/** Returns false when the task no longer exists. */
export async function updateTask(
  id: string,
  changes: TaskChanges,
): Promise<boolean> {
  const { data, error } = await tasksTable()
    .update(changes)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to update task ${id}: ${error.message}`, {
      cause: error,
    });
  }
  return data !== null;
}

/** Returns false when the task no longer exists. */
export async function moveTask(
  id: string,
  { status, beforeId }: TaskPlace,
): Promise<boolean> {
  const { data, error } = await connect().rpc("move_task", {
    task_id: id,
    new_status: status,
    before_id: beforeId ?? undefined,
  });

  if (error) {
    throw new Error(`Failed to move task ${id}: ${error.message}`, {
      cause: error,
    });
  }
  return data;
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await tasksTable().delete().eq("id", id);

  if (error) {
    throw new Error(`Failed to delete task ${id}: ${error.message}`, {
      cause: error,
    });
  }
}
