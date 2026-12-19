import { useDroppable } from "@dnd-kit/core";
import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleDotIcon,
  type LucideIcon,
} from "lucide-react";
import { TaskCard, type TaskHandlers } from "@/components/tasks/task-card";
import { Badge } from "@/components/ui/badge";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import {
  TASK_STATUS_LABELS,
  type Task,
  type TaskStatus,
} from "@/lib/tasks/task";
import { cn } from "@/lib/utils";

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

export const columnHeadingId = (status: TaskStatus) => `column-${status}`;

type TaskColumnProps = TaskHandlers & {
  status: TaskStatus;
  tasks: Task[];
};

export function TaskColumn({ status, tasks, ...handlers }: TaskColumnProps) {
  const headingId = columnHeadingId(status);
  const { active, isOver, setNodeRef } = useDroppable({ id: status });
  const isDropTarget = isOver && !tasks.some(({ id }) => id === active?.id);
  const { Icon, color } = STATUS_ICONS[status];

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={headingId}
      className={cn(
        "min-w-0 rounded-2xl bg-muted/60 p-3 transition-shadow dark:bg-muted/30",
        isDropTarget && "ring-2 ring-foreground/30",
      )}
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
