"use client";

import { PlusIcon } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { DeleteTaskDialog } from "@/components/tasks/delete-task-dialog";
import {
  columnHeadingId,
  editButtonId,
  TaskColumn,
} from "@/components/tasks/task-column";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import { Button } from "@/components/ui/button";
import { TASK_STATUSES, type Task } from "@/lib/tasks/task";

type OpenDialog = { opener: HTMLElement } & (
  | { type: "add" }
  | { type: "edit"; task: Task }
  | { type: "delete"; task: Task }
);

/** The button that opened the dialog is gone once its card moves or is deleted. */
function findFocusTarget(dialog: OpenDialog): HTMLElement | null {
  if (dialog.opener.isConnected || dialog.type === "add") return dialog.opener;
  const { task } = dialog;
  return (
    document.getElementById(editButtonId(task.id)) ??
    document.getElementById(columnHeadingId(task.status))
  );
}

type TaskBoardProps = {
  tasks: Task[];
};

export function TaskBoard({ tasks }: TaskBoardProps) {
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null);

  // Next.js keeps the state of a page it hides on navigation.
  useLayoutEffect(() => () => setOpenDialog(null), []);

  const dialogProps = openDialog && {
    finalFocus: () => findFocusTarget(openDialog),
    onClosed: () => setOpenDialog(null),
  };

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground tabular-nums">
          全{tasks.length}件のタスク
        </p>
        <Button
          size="lg"
          onClick={(event) =>
            setOpenDialog({ type: "add", opener: event.currentTarget })
          }
        >
          <PlusIcon aria-hidden data-icon="inline-start" />
          タスクを追加
        </Button>
      </div>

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

      {dialogProps && openDialog.type === "add" && (
        <TaskFormDialog {...dialogProps} />
      )}
      {dialogProps && openDialog.type === "edit" && (
        <TaskFormDialog task={openDialog.task} {...dialogProps} />
      )}
      {dialogProps && openDialog.type === "delete" && (
        <DeleteTaskDialog task={openDialog.task} {...dialogProps} />
      )}
    </>
  );
}
