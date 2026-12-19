import { useId } from "react";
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
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type Task,
  type TaskFieldErrors,
  type TaskInput,
} from "@/lib/tasks/task";

type TaskFieldsProps = {
  task?: Task;
  errors?: TaskFieldErrors;
};

export function TaskFields({ task, errors }: TaskFieldsProps) {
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
