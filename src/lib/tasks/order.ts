import type { Task, TaskStatus } from "@/lib/tasks/task";

/** Where a task goes: right before another one, or last in the column. */
export type TaskPlace = { status: TaskStatus; beforeId: Task["id"] | null };

/** Tells whether the task is already there. Works on a single column too. */
export function isCurrentPlace(
  tasks: Task[],
  id: Task["id"],
  { status, beforeId }: TaskPlace,
): boolean {
  const column = tasks.filter((task) => task.status === status);
  const index = column.findIndex((task) => task.id === id);
  if (index < 0) return false;
  return beforeId === id || beforeId === (column[index + 1]?.id ?? null);
}

/** Returns the tasks in their order after the move, like move_task in the DB. */
export function placeTask(
  tasks: Task[],
  id: Task["id"],
  place: TaskPlace,
): Task[] {
  const task = tasks.find((candidate) => candidate.id === id);
  if (!task || isCurrentPlace(tasks, id, place)) return tasks;

  const moved = { ...task, status: place.status };
  const others = tasks.filter((other) => other.id !== id);
  const index = others.findIndex((other) => other.id === place.beforeId);
  if (index < 0) return [...others, moved];
  return [...others.slice(0, index), moved, ...others.slice(index)];
}
