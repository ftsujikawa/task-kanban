import { useId, type ReactNode, type SubmitEvent } from "react";
import { addTask, editTask } from "@/app/actions";
import { Button } from "@/components/tasks/button";
import { Modal } from "@/components/tasks/modal";
import { useTaskAction } from "@/components/tasks/use-task-action";
import {
  parseTaskInput,
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type Task,
  type TaskInput,
} from "@/lib/tasks/task";

const CONTROL_CLASSES =
  "w-full border border-zinc-500 bg-background px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 aria-invalid:border-red-600";

type FieldProps = {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
};

function Field({ id, label, error, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {error && (
        <p
          id={`${id}-error`}
          className="text-sm text-red-700 dark:text-red-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}

type TaskFormDialogProps = {
  /** The task to edit. Adds a new one when omitted. */
  task?: Task;
  onClose: () => void;
};

export function TaskFormDialog({ task, onClose }: TaskFormDialogProps) {
  const { isPending, failure, setFailure, run } = useTaskAction(onClose);
  const formId = useId();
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
    run(() => (task ? editTask(task.id, parsed.input) : addTask(parsed.input)));
  }

  function fieldProps(name: keyof TaskInput) {
    return { id: `${formId}-${name}`, error: failure?.fieldErrors?.[name] };
  }

  function controlProps(name: keyof TaskInput) {
    const { id, error } = fieldProps(name);
    return {
      id,
      name,
      className: CONTROL_CLASSES,
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? `${id}-error` : undefined,
    };
  }

  return (
    <Modal
      title={task ? "タスクを編集" : "タスクを追加"}
      isPending={isPending}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Field {...fieldProps("title")} label="タイトル(必須)">
          <input
            {...controlProps("title")}
            type="text"
            autoComplete="off"
            aria-required
            defaultValue={task?.title}
          />
        </Field>
        <Field {...fieldProps("description")} label="説明(任意)">
          <textarea
            {...controlProps("description")}
            rows={4}
            defaultValue={task?.description}
          />
        </Field>
        <Field {...fieldProps("status")} label="ステータス">
          <select
            {...controlProps("status")}
            defaultValue={task?.status ?? "todo"}
          >
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {TASK_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>
        {failure && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {failure.message}
          </p>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" disabled={isPending} onClick={onClose}>
            キャンセル
          </Button>
          <Button variant="primary" type="submit" disabled={isPending}>
            {isPending ? "保存中…" : submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
