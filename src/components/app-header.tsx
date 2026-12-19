import { SquareKanbanIcon } from "lucide-react";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2.5 px-4 sm:px-8">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <SquareKanbanIcon aria-hidden className="size-4.5" />
        </span>
        <h1 className="font-heading font-semibold tracking-tight">
          タスク管理カンバン
        </h1>
      </div>
    </header>
  );
}
