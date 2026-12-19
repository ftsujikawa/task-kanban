import { DeleteTaskDialog } from "@/components/tasks/delete-task-dialog";
import { editButtonId } from "@/components/tasks/task-card";
import { columnHeadingId } from "@/components/tasks/task-column";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import type { Task } from "@/lib/tasks/task";

export type OpenDialog = { opener: HTMLElement } & (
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

type TaskDialogsProps = {
  openDialog: OpenDialog | null;
  onClosed: () => void;
};

export function TaskDialogs({ openDialog, onClosed }: TaskDialogsProps) {
  if (!openDialog) return null;

  const dialogProps = {
    finalFocus: () => findFocusTarget(openDialog),
    onClosed,
  };

  // Add and edit render the same component in the same position, so the keys
  // keep them from sharing state.
  switch (openDialog.type) {
    case "add":
      return <TaskFormDialog key="add" {...dialogProps} />;
    case "edit":
      return (
        <TaskFormDialog key="edit" task={openDialog.task} {...dialogProps} />
      );
    case "delete":
      return <DeleteTaskDialog task={openDialog.task} {...dialogProps} />;
  }
}
