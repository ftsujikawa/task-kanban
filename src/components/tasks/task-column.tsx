import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleDotIcon,
  PencilIcon,
  Trash2Icon,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import {
  TASK_STATUS_LABELS,
  type Task,
  type TaskStatus,
} from "@/lib/tasks/task";

const STATUS_ICONS: Record<TaskStatus, { Icon: LucideIcon; color: string }> = {
  todo: { Icon: CircleDashedIcon, color: "text-muted-foreground" },
  in_progress: {
    Icon: CircleDotIcon,
    color: "text-amber-600 dark:text-amber-400",
  },
  done: {
    Icon: CircleCheckIcon,
    color: "text-emerald-600 dark:text-emerald-400",
  },
};

export const editButtonId = (taskId: string) => `edit-task-${taskId}`;
export const columnHeadingId = (status: TaskStatus) => `column-${status}`;

type TaskHandlers = {
  onEdit: (task: Task, opener: HTMLElement) => void;
  onDelete: (task: Task, opener: HTMLElement) => void;
};

type TaskColumnProps = TaskHandlers & {
  status: TaskStatus;
  tasks: Task[];
};

export function TaskColumn({ status, tasks, ...handlers }: TaskColumnProps) {
  const headingId = columnHeadingId(status);
  const { Icon, color } = STATUS_ICONS[status];

  return (
    <section
      aria-labelledby={headingId}
      className="min-w-0 rounded-2xl bg-muted/60 p-3 dark:bg-muted/30"
    >
      <div className="mb-3 flex items-center gap-2 px-1">
        <Icon aria-hidden className={`size-4 shrink-0 ${color}`} />
        <h2
          id={headingId}
          tabIndex={-1}
          className="rounded-sm text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {TASK_STATUS_LABELS[status]}
        </h2>
        <Badge variant="outline" className="ml-auto bg-background tabular-nums">
          {tasks.length}件
        </Badge>
      </div>

      {tasks.length === 0 ? (
        <Empty className="border py-10">
          <EmptyDescription>タスクはありません</EmptyDescription>
        </Empty>
      ) : (
        <ul className="space-y-2.5">
          {tasks.map((task) => (
            <li key={task.id}>
              <TaskCard task={task} {...handlers} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TaskCard({ task, onEdit, onDelete }: TaskHandlers & { task: Task }) {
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
