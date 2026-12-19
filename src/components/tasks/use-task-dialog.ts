import { useState } from "react";
import { useTaskAction } from "@/components/tasks/use-task-action";

/** State for a dialog that opens on mount and runs one Server Action. */
export function useTaskDialog(onClosed: () => void) {
  const [isOpen, setIsOpen] = useState(true);
  const { isPending, ...action } = useTaskAction(() => setIsOpen(false));

  return {
    ...action,
    isPending,
    // Also blocks a second submit while the closing animation plays.
    isLocked: isPending || !isOpen,
    rootProps: {
      open: isOpen,
      onOpenChange: (open: boolean) => {
        if (!isPending) setIsOpen(open);
      },
      onOpenChangeComplete: (open: boolean) => {
        if (!open) onClosed();
      },
    },
  };
}
