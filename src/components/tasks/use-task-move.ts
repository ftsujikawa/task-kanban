import { useLayoutEffect, useOptimistic, useRef } from "react";
import { moveTask } from "@/app/actions";
import { moveHandleId } from "@/components/tasks/task-card";
import type { TaskMove } from "@/components/tasks/task-drag-area";
import { useTaskAction } from "@/components/tasks/use-task-action";
import { placeTask } from "@/lib/tasks/order";
import type { Task } from "@/lib/tasks/task";

/** Shows a moved card in its new place right away, and back if saving fails. */
export function useTaskMove(tasks: Task[]) {
  const [visibleTasks, showMove] = useOptimistic(
    tasks,
    (current, { task, place }: TaskMove) => placeTask(current, task.id, place),
  );
  const { isPending, failure, setFailure, run } = useTaskAction(() => {});
  const keepFocus = useFocusOnMovedCard(visibleTasks, isPending);

  function move(taskMove: TaskMove): void {
    const { task, place, isKeyboard } = taskMove;
    keepFocus(isKeyboard ? task.id : null);
    run(() => {
      showMove(taskMove);
      return moveTask(task.id, place.status, place.beforeId);
    });
  }

  return { visibleTasks, failure, clearFailure: () => setFailure(null), move };
}

/**
 * Moving a card in the DOM drops the focus of its move handle. Returns a
 * function that keeps the focus on the given card until the move is saved or
 * taken back, or stops doing so when given null.
 */
function useFocusOnMovedCard(visibleTasks: Task[], isPending: boolean) {
  const taskIdRef = useRef<Task["id"] | null>(null);

  useLayoutEffect(() => {
    const taskId = taskIdRef.current;
    if (taskId === null) return;

    if (document.activeElement === document.body) {
      document.getElementById(moveHandleId(taskId))?.focus();
    }
    if (!isPending) taskIdRef.current = null;
  }, [visibleTasks, isPending]);

  return (taskId: Task["id"] | null) => {
    taskIdRef.current = taskId;
  };
}
