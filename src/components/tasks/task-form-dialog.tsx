import type { SubmitEvent } from "react";
import { addTask, editTask } from "@/app/actions";
import { FailureAlert } from "@/components/tasks/failure-alert";
import { TaskFields } from "@/components/tasks/task-fields";
import { useTaskDialog } from "@/components/tasks/use-task-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  findChanges,
  parseTaskInput,
  type Task,
  type TaskActionResult,
  type TaskInput,
} from "@/lib/tasks/task";

type TaskFormDialogProps = {
  /** The task to edit. Adds a new one when omitted. */
  task?: Task;
  finalFocus: () => HTMLElement | null;
  onClosed: () => void;
};

/** The task is the one shown when the form opened, not the latest version. */
async function save(
  task: Task | undefined,
  input: TaskInput,
): Promise<TaskActionResult> {
  if (!task) return addTask(input);

  const changes = findChanges(task, input);
  if (Object.keys(changes).length === 0) return { ok: true };
  return editTask(task.id, changes);
}

export function TaskFormDialog({
  task,
  finalFocus,
  onClosed,
}: TaskFormDialogProps) {
  const { isPending, isLocked, failure, setFailure, run, rootProps } =
    useTaskDialog(onClosed);
  const submitLabel = task ? "保存" : "追加";

  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const parsed = parseTaskInput(Object.fromEntries(formData));

    if (!parsed.ok) {
      setFailure({
        ok: false,
        message: "入力内容を確認してください。",
        fieldErrors: parsed.fieldErrors,
      });
      return;
    }
    run(() => save(task, parsed.input));
  }

  return (
    <Dialog {...rootProps} disablePointerDismissal>
      <DialogContent
        finalFocus={finalFocus}
        showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>{task ? "タスクを編集" : "タスクを追加"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="grid gap-5">
          <TaskFields task={task} errors={failure?.fieldErrors} />
          {failure && <FailureAlert message={failure.message} />}
          <DialogFooter>
            <DialogClose
              render={<Button variant="outline" size="lg" />}
              disabled={isLocked}
            >
              キャンセル
            </DialogClose>
            <Button type="submit" size="lg" disabled={isLocked}>
              {isPending ? "保存中…" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
