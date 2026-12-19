import { PencilIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Task } from "@/lib/tasks/task";

export const editButtonId = (taskId: string) => `edit-task-${taskId}`;

export type TaskHandlers = {
  onEdit: (task: Task, opener: HTMLElement) => void;
  onDelete: (task: Task, opener: HTMLElement) => void;
};

type TaskCardProps = TaskHandlers & {
  task: Task;
};

export function TaskCard({ task, onEdit, onDelete }: TaskCardProps) {
  return (
    <Card size="sm" className="shadow-xs transition-shadow hover:shadow-md">
      <CardHeader>
        <CardTitle className="min-w-0 pt-1 wrap-anywhere">
          <h3>{task.title}</h3>
        </CardTitle>
        <CardAction className="flex gap-0.5 text-muted-foreground">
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
      {task.description && (
        <CardContent>
          <p className="whitespace-pre-wrap text-muted-foreground wrap-anywhere">
            {task.description}
          </p>
        </CardContent>
      )}
    </Card>
  );
}
