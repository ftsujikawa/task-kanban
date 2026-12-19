"use client";

import { useLayoutEffect, useState } from "react";
import { TaskBoardToolbar } from "@/components/tasks/task-board-toolbar";
import { TaskColumn } from "@/components/tasks/task-column";
import { TaskDialogs, type OpenDialog } from "@/components/tasks/task-dialogs";
import { TASK_STATUSES, type Task } from "@/lib/tasks/task";

type TaskBoardProps = {
  tasks: Task[];
};

export function TaskBoard({ tasks }: TaskBoardProps) {
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null);

  // Next.js keeps the state of a page it hides on navigation.
  useLayoutEffect(() => () => setOpenDialog(null), []);

  return (
    <>
      <TaskBoardToolbar
        taskCount={tasks.length}
        onAdd={(opener) => setOpenDialog({ type: "add", opener })}
      />

      <div className="grid items-start gap-4 md:grid-cols-3">
        {TASK_STATUSES.map((status) => (
          <TaskColumn
            key={status}
            status={status}
            tasks={tasks.filter((task) => task.status === status)}
            onEdit={(task, opener) =>
              setOpenDialog({ type: "edit", task, opener })
            }
            onDelete={(task, opener) =>
              setOpenDialog({ type: "delete", task, opener })
            }
          />
        ))}
      </div>

      <TaskDialogs
        openDialog={openDialog}
        onClosed={() => setOpenDialog(null)}
      />
    </>
  );
}
