import { useId, type SubmitEvent } from "react";
import { addTask, editTask } from "@/app/actions";
import { FailureAlert } from "@/components/tasks/failure-alert";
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
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  parseTaskInput,
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type Task,
  type TaskFieldErrors,
  type TaskInput,
} from "@/lib/tasks/task";

type TaskFormDialogProps = {
  /** The task to edit. Adds a new one when omitted. */
  task?: Task;
  finalFocus: () => HTMLElement | null;
  onClosed: () => void;
};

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
    run(() => (task ? editTask(task.id, parsed.input) : addTask(parsed.input)));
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

type TaskFieldsProps = {
  task?: Task;
  errors?: TaskFieldErrors;
};

function TaskFields({ task, errors }: TaskFieldsProps) {
  const formId = useId();
  const fieldId = (name: keyof TaskInput) => `${formId}-${name}`;
  const errorId = (name: keyof TaskInput) => `${fieldId(name)}-error`;

  function controlProps(name: keyof TaskInput) {
    return {
      id: fieldId(name),
      name,
      "aria-invalid": Boolean(errors?.[name]),
      "aria-describedby": errors?.[name] ? errorId(name) : undefined,
    };
  }

  return (
    <FieldGroup>
      <Field data-invalid={Boolean(errors?.title)}>
        <FieldLabel htmlFor={fieldId("title")}>タイトル(必須)</FieldLabel>
        <Input
          {...controlProps("title")}
          type="text"
          autoComplete="off"
          aria-required
          defaultValue={task?.title}
        />
        <FieldError id={errorId("title")}>{errors?.title}</FieldError>
      </Field>
      <Field data-invalid={Boolean(errors?.description)}>
        <FieldLabel htmlFor={fieldId("description")}>説明(任意)</FieldLabel>
        <Textarea
          {...controlProps("description")}
          className="min-h-28"
          defaultValue={task?.description}
        />
        <FieldError id={errorId("description")}>
          {errors?.description}
        </FieldError>
      </Field>
      <Field data-invalid={Boolean(errors?.status)}>
        <FieldLabel htmlFor={fieldId("status")}>ステータス</FieldLabel>
        <NativeSelect
          {...controlProps("status")}
          defaultValue={task?.status ?? "todo"}
        >
          {TASK_STATUSES.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {TASK_STATUS_LABELS[status]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <FieldError id={errorId("status")}>{errors?.status}</FieldError>
      </Field>
    </FieldGroup>
  );
}
