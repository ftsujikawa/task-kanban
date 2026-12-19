import { Trash2Icon } from "lucide-react";
import { removeTask } from "@/app/actions";
import { FailureAlert } from "@/components/tasks/failure-alert";
import { useTaskDialog } from "@/components/tasks/use-task-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Task } from "@/lib/tasks/task";

type DeleteTaskDialogProps = {
  task: Task;
  finalFocus: () => HTMLElement | null;
  onClosed: () => void;
};

export function DeleteTaskDialog({
  task,
  finalFocus,
  onClosed,
}: DeleteTaskDialogProps) {
  const { isPending, isLocked, failure, run, rootProps } =
    useTaskDialog(onClosed);

  return (
    <AlertDialog {...rootProps}>
      <AlertDialogContent finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <Trash2Icon aria-hidden />
          </AlertDialogMedia>
          <AlertDialogTitle>タスクを削除</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            「{task.title}」を削除しますか?この操作は取り消せません。
          </AlertDialogDescription>
        </AlertDialogHeader>
        {failure && <FailureAlert message={failure.message} />}
        <AlertDialogFooter>
          <AlertDialogCancel size="lg" disabled={isLocked}>
            キャンセル
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="lg"
            disabled={isLocked}
            onClick={() => run(() => removeTask(task.id))}
          >
            {isPending ? "削除中…" : "削除"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
