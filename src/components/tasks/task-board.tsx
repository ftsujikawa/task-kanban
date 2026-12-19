"use client";

import { useLayoutEffect, useState } from "react";
import { FailureAlert } from "@/components/tasks/failure-alert";
import { TaskBoardToolbar } from "@/components/tasks/task-board-toolbar";
import { TaskColumn } from "@/components/tasks/task-column";
import { TaskDialogs, type OpenDialog } from "@/components/tasks/task-dialogs";
import { TaskDragArea } from "@/components/tasks/task-drag-area";
import { useTaskMove } from "@/components/tasks/use-task-move";
import { TASK_STATUSES, type Task } from "@/lib/tasks/task";

type TaskBoardProps = {
  tasks: Task[];
};

export function TaskBoard({ tasks }: TaskBoardProps) {
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null);
  const { visibleTasks, failure, clearFailure, move } = useTaskMove(tasks);

  // Next.js keeps the state of a page it hides on navigation.
  useLayoutEffect(() => () => setOpenDialog(null), []);

  function open(dialog: OpenDialog): void {
    clearFailure();
    setOpenDialog(dialog);
  }

  return (
    <>
      <TaskBoardToolbar
        taskCount={tasks.length}
        onAdd={(opener) => open({ type: "add", opener })}
      />

      {failure && (
        <div className="mb-4">
          <FailureAlert message={failure.message} />
        </div>
      )}

      <TaskDragArea
        tasks={visibleTasks}
        onDragStart={clearFailure}
        onMove={move}
      >
        <div className="grid items-start gap-4 md:grid-cols-3">
          {TASK_STATUSES.map((status) => (
            <TaskColumn
              key={status}
              status={status}
              tasks={visibleTasks.filter((task) => task.status === status)}
              onEdit={(task, opener) => open({ type: "edit", task, opener })}
              onDelete={(task, opener) => open({ type: "delete", task, opener })}
            />
          ))}
        </div>
      </TaskDragArea>

      <TaskDialogs
        openDialog={openDialog}
        onClosed={() => setOpenDialog(null)}
      />
    </>
  );
}
