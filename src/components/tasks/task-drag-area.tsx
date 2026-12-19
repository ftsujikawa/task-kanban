import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useState, type ReactNode } from "react";
import {
  buildAnnouncements,
  detectColumn,
  findStatus,
  moveByColumn,
  SCREEN_READER_INSTRUCTIONS,
} from "@/components/tasks/drag-options";
import { TaskCardPreview } from "@/components/tasks/task-card";
import type { Task, TaskStatus } from "@/lib/tasks/task";

// A short move or a quick tap stays a click, and a swipe still scrolls.
const MOUSE_ACTIVATION = { distance: 8 };
const TOUCH_ACTIVATION = { delay: 250, tolerance: 8 };

export type TaskMove = {
  task: Task;
  status: TaskStatus;
  isKeyboard: boolean;
};

type TaskDragAreaProps = {
  tasks: Task[];
  onDragStart: () => void;
  onMove: (move: TaskMove) => void;
  children: ReactNode;
};

/** Lets the cards inside be dropped on another column. */
export function TaskDragArea({
  tasks,
  onDragStart,
  onMove,
  children,
}: TaskDragAreaProps) {
  const [activeId, setActiveId] = useState<Task["id"] | null>(null);
  const activeTask = tasks.find((task) => task.id === activeId);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: MOUSE_ACTIVATION }),
    useSensor(TouchSensor, { activationConstraint: TOUCH_ACTIVATION }),
    useSensor(KeyboardSensor, {
      coordinateGetter: moveByColumn,
      scrollBehavior: "auto",
    }),
  );

  function handleDragEnd({ active, over, activatorEvent }: DragEndEvent): void {
    setActiveId(null);
    const task = tasks.find(({ id }) => id === active.id);
    const status = findStatus(over?.id);
    if (!task || !status || status === task.status) return;
    onMove({
      task,
      status,
      isKeyboard: activatorEvent instanceof KeyboardEvent,
    });
  }

  return (
    <DndContext
      // Without a fixed id the server and the browser generate different ones.
      id="task-board"
      sensors={sensors}
      collisionDetection={detectColumn}
      accessibility={{
        announcements: buildAnnouncements(tasks),
        screenReaderInstructions: SCREEN_READER_INSTRUCTIONS,
      }}
      onDragStart={({ active }) => {
        setActiveId(String(active.id));
        onDragStart();
      }}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        {activeTask && <TaskCardPreview task={activeTask} />}
      </DragOverlay>
    </DndContext>
  );
}
