import { connection } from "next/server";
import { TaskBoard } from "@/components/tasks/task-board";
import { listTasks } from "@/lib/tasks/repository";
import type { Task } from "@/lib/tasks/task";

export async function TaskList() {
  // Stops prerendering here, so the catch below never sees a build-time abort.
  await connection();

  let tasks: Task[];
  try {
    tasks = await listTasks();
  } catch (error) {
    console.error("[Tasks]", error);
    return (
      <p
        role="alert"
        className="border-l-4 border-red-600 bg-red-50 px-4 py-3 text-red-800 dark:bg-red-950 dark:text-red-200"
      >
        タスクを読み込めませんでした。時間をおいてページを再読み込みしてください。
      </p>
    );
  }

  return <TaskBoard tasks={tasks} />;
}
