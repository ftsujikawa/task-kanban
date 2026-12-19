import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { Task, TaskChanges, TaskInput } from "@/lib/tasks/task";

function tasksTable() {
  const client: SupabaseClient<Database> = createSupabaseClient();
  return client.from("tasks");
}

/** Oldest first. The id breaks ties so the order stays stable. */
export async function listTasks(): Promise<Task[]> {
  const { data, error } = await tasksTable()
    .select("*")
    .order("created_at")
    .order("id");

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

export async function deleteTask(id: string): Promise<void> {
  const { error } = await tasksTable().delete().eq("id", id);

  if (error) {
    throw new Error(`Failed to delete task ${id}: ${error.message}`, {
      cause: error,
    });
  }
}
