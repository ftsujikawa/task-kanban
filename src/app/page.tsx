import { Suspense } from "react";
import { TaskList } from "@/app/task-list";
import { AppHeader } from "@/components/app-header";
import { TaskBoardSkeleton } from "@/components/tasks/task-board-skeleton";

export default function Home() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <Suspense fallback={<TaskBoardSkeleton />}>
          <TaskList />
        </Suspense>
      </main>
    </>
  );
}
