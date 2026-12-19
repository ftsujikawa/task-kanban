import { Suspense } from "react";
import { TaskList } from "@/app/task-list";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 font-sans sm:px-8 sm:py-16">
      <h1 className="mb-6 text-3xl font-bold tracking-tighter sm:text-5xl">
        タスク管理カンバン
      </h1>
      <Suspense fallback={<p role="status">タスクを読み込んでいます…</p>}>
        <TaskList />
      </Suspense>
    </main>
  );
}
