import { useDraggable } from "@dnd-kit/core";
import { GripVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Task } from "@/lib/tasks/task";
import { cn } from "@/lib/utils";

export const moveHandleId = (taskId: string) => `move-task-${taskId}`;
export const editButtonId = (taskId: string) => `edit-task-${taskId}`;

export type TaskHandlers = {
  onEdit: (task: Task, opener: HTMLElement) => void;
  onDelete: (task: Task, opener: HTMLElement) => void;
};

type TaskCardProps = TaskHandlers & {
  task: Task;
};

export function TaskCard({ task, onEdit, onDelete }: TaskCardProps) {
  const {
    attributes,
    listeners,
    isDragging,
    setNodeRef,
    setActivatorNodeRef,
  } = useDraggable({
    id: task.id,
    attributes: { roleDescription: "ドラッグハンドル" },
  });

  // The whole card reacts to the mouse and touch, but only the handle to keys.
  return (
    <Card
      ref={setNodeRef}
      size="sm"
      className={cn(
        "cursor-grab shadow-xs transition-shadow select-none hover:shadow-md",
        isDragging && "opacity-40",
      )}
      {...listeners}
    >
      <CardHeader>
        <CardTitle className="min-w-0 pt-1 wrap-anywhere">
          <h3>{task.title}</h3>
        </CardTitle>
        <CardAction className="flex gap-0.5 text-muted-foreground">
          <Button
            ref={setActivatorNodeRef}
            variant="ghost"
            size="icon-sm"
            className="w-5 cursor-grab"
            {...attributes}
            id={moveHandleId(task.id)}
            aria-label={`「${task.title}」を移動`}
          >
            <GripVerticalIcon aria-hidden />
          </Button>
          <Button
            id={editButtonId(task.id)}
            variant="ghost"
            size="icon-sm"
            aria-label={`「${task.title}」を編集`}
            onClick={(event) => onEdit(task, event.currentTarget)}
          >
            <PencilIcon aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="hover:bg-destructive/10 hover:text-destructive"
            aria-label={`「${task.title}」を削除`}
            onClick={(event) => onDelete(task, event.currentTarget)}
          >
            <Trash2Icon aria-hidden />
          </Button>
        </CardAction>
      </CardHeader>
      <TaskDescription task={task} />
    </Card>
  );
}

/**
 * The copy that follows the pointer. The card itself stays in its column. It is
 * see-through so it does not hide the line that shows where it would land.
 */
export function TaskCardPreview({ task }: { task: Task }) {
  return (
    <Card aria-hidden size="sm" className="cursor-grabbing opacity-70 shadow-md">
      <CardHeader>
        <CardTitle className="min-w-0 pt-1 wrap-anywhere">
          {task.title}
        </CardTitle>
      </CardHeader>
      <TaskDescription task={task} />
    </Card>
  );
}

function TaskDescription({ task }: { task: Task }) {
  if (!task.description) return null;
  return (
    <CardContent>
      <p className="whitespace-pre-wrap text-muted-foreground wrap-anywhere">
        {task.description}
      </p>
    </CardContent>
  );
}
