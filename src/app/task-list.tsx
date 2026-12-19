import { connection } from "next/server";
import { FailureAlert } from "@/components/tasks/failure-alert";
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
      <FailureAlert message="タスクを読み込めませんでした。時間をおいてページを再読み込みしてください。" />
    );
  }

  return <TaskBoard tasks={tasks} />;
}
