import { useLayoutEffect, useOptimistic, useRef } from "react";
import { moveTask } from "@/app/actions";
import { moveHandleId } from "@/components/tasks/task-card";
import type { TaskMove } from "@/components/tasks/task-drag-area";
import { useTaskAction } from "@/components/tasks/use-task-action";
import type { Task, TaskStatus } from "@/lib/tasks/task";

type StatusChange = { id: Task["id"]; status: TaskStatus };

function applyChange(tasks: Task[], { id, status }: StatusChange): Task[] {
  return tasks.map((task) => (task.id === id ? { ...task, status } : task));
}

/** Shows a moved card in its new column right away, and back if saving fails. */
export function useTaskMove(tasks: Task[]) {
  const [visibleTasks, showChange] = useOptimistic(tasks, applyChange);
  const { failure, setFailure, run } = useTaskAction(() => {});
  const keepFocus = useFocusOnMovedCard(visibleTasks);

  function move({ task, status, isKeyboard }: TaskMove): void {
    keepFocus(isKeyboard ? task.id : null);
    run(() => {
      showChange({ id: task.id, status });
      return moveTask(task.id, status);
    });
  }

  return { visibleTasks, failure, clearFailure: () => setFailure(null), move };
}

/**
 * A card that changes columns is mounted again, which drops the focus of its
 * move handle. Returns a function that keeps the focus on the given card, or
 * stops doing so when given null.
 */
function useFocusOnMovedCard(visibleTasks: Task[]) {
  const handleRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const handle = handleRef.current;
    if (!handle || handle.isConnected) return;

    const isFocusLost = document.activeElement === document.body;
    handleRef.current = isFocusLost ? document.getElementById(handle.id) : null;
    handleRef.current?.focus();
  }, [visibleTasks]);

  return (taskId: Task["id"] | null) => {
    handleRef.current =
      taskId === null ? null : document.getElementById(moveHandleId(taskId));
  };
}
