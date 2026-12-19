import { useState, useTransition } from "react";
import type { TaskActionFailure, TaskActionResult } from "@/lib/tasks/task";

interface TaskActionState {
  isPending: boolean;
  failure: TaskActionFailure | null;
  setFailure: (failure: TaskActionFailure | null) => void;
  run: (action: () => Promise<TaskActionResult>) => void;
}

const CONNECTION_FAILURE: TaskActionFailure = {
  ok: false,
  message: "通信できませんでした。接続を確認してもう一度お試しください。",
};

/** Runs a Server Action and keeps its failure, or reports success. */
export function useTaskAction(onSuccess: () => void): TaskActionState {
  const [isPending, startTransition] = useTransition();
  const [failure, setFailure] = useState<TaskActionFailure | null>(null);

  function run(action: () => Promise<TaskActionResult>): void {
    startTransition(async () => {
      const result = await action().catch(() => CONNECTION_FAILURE);

      // Updates after an await need their own transition. It also makes the
      // dialog close together with the refreshed list.
      startTransition(() => {
        if (result.ok) onSuccess();
        else setFailure(result);
      });
    });
  }

  return { isPending, failure, setFailure, run };
}
