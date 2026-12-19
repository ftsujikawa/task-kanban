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
  detectPlace,
  findPlace,
  moveByPlace,
  SCREEN_READER_INSTRUCTIONS,
} from "@/components/tasks/drag-options";
import { TaskCardPreview } from "@/components/tasks/task-card";
import { isCurrentPlace, type TaskPlace } from "@/lib/tasks/order";
import type { Task } from "@/lib/tasks/task";

// A short move or a quick tap stays a click, and a swipe still scrolls.
const MOUSE_ACTIVATION = { distance: 8 };
const TOUCH_ACTIVATION = { delay: 250, tolerance: 8 };

export type TaskMove = {
  task: Task;
  place: TaskPlace;
  isKeyboard: boolean;
};

type TaskDragAreaProps = {
  tasks: Task[];
  onDragStart: () => void;
  onMove: (move: TaskMove) => void;
  children: ReactNode;
};

/** Lets the cards inside be dropped at another place on the board. */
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
      coordinateGetter: moveByPlace(tasks),
      scrollBehavior: "auto",
    }),
  );

  function handleDragEnd({ active, over, activatorEvent }: DragEndEvent): void {
    setActiveId(null);
    const task = tasks.find(({ id }) => id === active.id);
    const place = findPlace(tasks, over?.id);
    if (!task || !place || isCurrentPlace(tasks, task.id, place)) return;
    onMove({
      task,
      place,
      isKeyboard: activatorEvent instanceof KeyboardEvent,
    });
  }

  return (
    <DndContext
      // Without a fixed id the server and the browser generate different ones.
      id="task-board"
      sensors={sensors}
      collisionDetection={detectPlace}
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
