import { Skeleton } from "@/components/ui/skeleton";
import { TASK_STATUSES } from "@/lib/tasks/task";

/** Mirrors the layout of TaskBoard so the page does not jump when it loads. */
export function TaskBoardSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">タスクを読み込んでいます…</span>
      <div className="mb-5 flex items-center justify-between">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="grid items-start gap-4 md:grid-cols-3">
        {TASK_STATUSES.map((status) => (
          <div key={status} className="space-y-2.5 rounded-2xl bg-muted/60 p-3 dark:bg-muted/30">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
