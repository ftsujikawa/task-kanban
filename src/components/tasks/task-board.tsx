"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/tasks/button";
import { DeleteTaskDialog } from "@/components/tasks/delete-task-dialog";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import {
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type Task,
  type TaskStatus,
} from "@/lib/tasks/task";

const STATUS_ACCENTS: Record<TaskStatus, string> = {
  todo: "border-zinc-500",
  in_progress: "border-amber-500",
  done: "border-emerald-600",
};

type OpenDialog =
  | { type: "add" }
  | { type: "edit"; task: Task }
  | { type: "delete"; task: Task };

const editButtonId = (taskId: string) => `edit-task-${taskId}`;
const columnHeadingId = (status: TaskStatus) => `column-${status}`;

/** The browser drops focus to the body when the button that opened a dialog is gone. */
function restoreLostFocus(task: Task): void {
  if (document.activeElement !== document.body) return;
  const target =
    document.getElementById(editButtonId(task.id)) ??
    document.getElementById(columnHeadingId(task.status));
  target?.focus();
}

type TaskBoardProps = {
  tasks: Task[];
};

export function TaskBoard({ tasks }: TaskBoardProps) {
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null);
  const closeDialog = () => setOpenDialog(null);

  // The cleanup runs once the dialog has closed and the new list is on screen.
  useEffect(() => {
    if (!openDialog || openDialog.type === "add") return;
    const { task } = openDialog;
    return () => restoreLostFocus(task);
  }, [openDialog]);

  return (
    <>
      <div className="mb-8 flex justify-end">
        <Button variant="primary" onClick={() => setOpenDialog({ type: "add" })}>
          タスクを追加
        </Button>
      </div>

      <div className="grid items-start gap-x-6 gap-y-10 md:grid-cols-3">
        {TASK_STATUSES.map((status) => (
          <TaskColumn
            key={status}
            status={status}
            tasks={tasks.filter((task) => task.status === status)}
            onEdit={(task) => setOpenDialog({ type: "edit", task })}
            onDelete={(task) => setOpenDialog({ type: "delete", task })}
          />
        ))}
      </div>

      {openDialog?.type === "add" && <TaskFormDialog onClose={closeDialog} />}
      {openDialog?.type === "edit" && (
        <TaskFormDialog task={openDialog.task} onClose={closeDialog} />
      )}
      {openDialog?.type === "delete" && (
        <DeleteTaskDialog task={openDialog.task} onClose={closeDialog} />
      )}
    </>
  );
}

type TaskColumnProps = {
  status: TaskStatus;
  tasks: Task[];
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
};

function TaskColumn({ status, tasks, onEdit, onDelete }: TaskColumnProps) {
  const headingId = columnHeadingId(status);

  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <div
        className={`mb-4 flex items-baseline justify-between border-t-4 pt-3 ${STATUS_ACCENTS[status]}`}
      >
        <h2
          id={headingId}
          tabIndex={-1}
          className="text-lg font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          {TASK_STATUS_LABELS[status]}
        </h2>
        <span className="font-mono text-sm tabular-nums text-zinc-600 dark:text-zinc-400">
          {tasks.length}件
        </span>
      </div>

      {tasks.length === 0 ? (
        <p className="border border-dashed border-zinc-400 px-4 py-8 text-center text-sm text-zinc-600 dark:border-zinc-600 dark:text-zinc-400">
          タスクはありません
        </p>
      ) : (
        <ul className="space-y-3">
          {tasks.map((task) => (
            <li
              key={task.id}
              className={`border border-l-4 bg-background p-4 shadow-sm transition-shadow hover:shadow-md ${STATUS_ACCENTS[status]}`}
            >
              <h3 className="break-words font-semibold">{task.title}</h3>
              {task.description && (
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-zinc-700 dark:text-zinc-300">
                  {task.description}
                </p>
              )}
              <div className="-mr-2 mt-3 flex justify-end gap-1">
                <Button
                  id={editButtonId(task.id)}
                  variant="quiet"
                  aria-label={`「${task.title}」を編集`}
                  onClick={() => onEdit(task)}
                >
                  編集
                </Button>
                <Button
                  variant="quiet"
                  aria-label={`「${task.title}」を削除`}
                  onClick={() => onDelete(task)}
                >
                  削除
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
