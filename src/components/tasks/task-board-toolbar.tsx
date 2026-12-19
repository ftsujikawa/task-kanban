import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

type TaskBoardToolbarProps = {
  taskCount: number;
  onAdd: (opener: HTMLElement) => void;
};

export function TaskBoardToolbar({ taskCount, onAdd }: TaskBoardToolbarProps) {
  return (
    <div className="mb-5 flex items-center justify-between gap-4">
      <p className="text-sm text-muted-foreground tabular-nums">
        全{taskCount}件のタスク
      </p>
      <Button size="lg" onClick={(event) => onAdd(event.currentTarget)}>
        <PlusIcon aria-hidden data-icon="inline-start" />
        タスクを追加
      </Button>
    </div>
  );
}
