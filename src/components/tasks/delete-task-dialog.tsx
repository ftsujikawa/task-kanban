import { removeTask } from "@/app/actions";
import { Button } from "@/components/tasks/button";
import { Modal } from "@/components/tasks/modal";
import { useTaskAction } from "@/components/tasks/use-task-action";
import type { Task } from "@/lib/tasks/task";

type DeleteTaskDialogProps = {
  task: Task;
  onClose: () => void;
};

export function DeleteTaskDialog({ task, onClose }: DeleteTaskDialogProps) {
  const { isPending, failure, run } = useTaskAction(onClose);

  return (
    <Modal title="タスクを削除" isPending={isPending} onClose={onClose}>
      <p className="break-words">
        「{task.title}」を削除しますか?この操作は取り消せません。
      </p>
      {failure && (
        <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-400">
          {failure.message}
        </p>
      )}
      <div className="mt-8 flex justify-end gap-3">
        <Button variant="secondary" disabled={isPending} onClick={onClose}>
          キャンセル
        </Button>
        <Button
          variant="danger"
          disabled={isPending}
          onClick={() => run(() => removeTask(task.id))}
        >
          {isPending ? "削除中…" : "削除"}
        </Button>
      </div>
    </Modal>
  );
}
