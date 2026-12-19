import {
  KeyboardCode,
  pointerWithin,
  type Announcements,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type Task,
  type TaskStatus,
} from "@/lib/tasks/task";

/** Keeps a card moved by keyboard inside the column's padding. */
const COLUMN_INSET = 12;

const KEY_STEPS: Record<string, number> = {
  [KeyboardCode.Left]: -1,
  [KeyboardCode.Up]: -1,
  [KeyboardCode.Right]: 1,
  [KeyboardCode.Down]: 1,
};

/** The droppable ids are the statuses, but the library widens their type. */
export function findStatus(
  id: UniqueIdentifier | undefined,
): TaskStatus | undefined {
  return TASK_STATUSES.find((status) => status === id);
}

/** Keyboard drags have no pointer, so the card's top left corner stands in. */
export const detectColumn: CollisionDetection = (args) =>
  pointerWithin({
    ...args,
    pointerCoordinates: args.pointerCoordinates ?? {
      x: args.collisionRect.left,
      y: args.collisionRect.top,
    },
  });

/** Moves a whole column per key press. Columns are stacked on small screens. */
export const moveByColumn: KeyboardCoordinateGetter = (event, { context }) => {
  const step = KEY_STEPS[event.code];
  const current = findStatus(context.over?.id);
  if (!step || !current) return;

  event.preventDefault();
  const next = TASK_STATUSES[TASK_STATUSES.indexOf(current) + step];
  const rect = next && context.droppableRects.get(next);
  if (!rect) return;
  return { x: rect.left + COLUMN_INSET, y: rect.top + COLUMN_INSET };
};

export const SCREEN_READER_INSTRUCTIONS = {
  draggable:
    "スペースキーか Enter キーで持ち上げ、矢印キーで列を選び、もう一度スペースキーか Enter キーで置きます。Esc キーで取り消します。",
};

export function buildAnnouncements(tasks: Task[]): Announcements {
  const describe = (id: UniqueIdentifier) =>
    `「${tasks.find((task) => task.id === id)?.title ?? "タスク"}」`;

  return {
    onDragStart: ({ active }) => `${describe(active.id)}を持ち上げました。`,
    onDragOver: ({ active, over }) => {
      const status = findStatus(over?.id);
      return status
        ? `${describe(active.id)}は ${TASK_STATUS_LABELS[status]} の上にあります。`
        : `${describe(active.id)}は列の外にあります。`;
    },
    onDragEnd: ({ active, over }) => {
      const status = findStatus(over?.id);
      const task = tasks.find(({ id }) => id === active.id);
      return status && status !== task?.status
        ? `${describe(active.id)}を ${TASK_STATUS_LABELS[status]} に移動しました。`
        : `${describe(active.id)}を元の列に置きました。`;
    },
    onDragCancel: ({ active }) =>
      `${describe(active.id)}の移動を取り消しました。`,
  };
}
