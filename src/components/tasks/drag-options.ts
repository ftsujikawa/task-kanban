import {
  KeyboardCode,
  pointerWithin,
  type Announcements,
  type CollisionDetection,
  type DroppableContainer,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { placeTask, type TaskPlace } from "@/lib/tasks/order";
import {
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type Task,
  type TaskStatus,
} from "@/lib/tasks/task";

/** Keeps a card moved by keyboard inside the padding of an empty column. */
const COLUMN_INSET = 12;

const VERTICAL_STEPS: Record<string, number> = {
  [KeyboardCode.Up]: -1,
  [KeyboardCode.Down]: 1,
};
const HORIZONTAL_STEPS: Record<string, number> = {
  [KeyboardCode.Left]: -1,
  [KeyboardCode.Right]: 1,
};

function findStatus(id: UniqueIdentifier | undefined): TaskStatus | undefined {
  return TASK_STATUSES.find((status) => status === id);
}

/** Being over a card means before it, and over a column means last in it. */
export function findPlace(
  tasks: Task[],
  overId: UniqueIdentifier | undefined,
): TaskPlace | null {
  const status = findStatus(overId);
  if (status) return { status, beforeId: null };

  const next = tasks.find((task) => task.id === overId);
  return next ? { status: next.status, beforeId: next.id } : null;
}

/** Finds the column, then the first card whose middle is below the pointer. */
export const detectPlace: CollisionDetection = (args) => {
  // Keyboard drags have no pointer, so the card's top left corner stands in.
  const point = args.pointerCoordinates ?? {
    x: args.collisionRect.left,
    y: args.collisionRect.top,
  };
  const isColumn = ({ id }: DroppableContainer) => findStatus(id) !== undefined;
  const [column] = pointerWithin({
    ...args,
    droppableContainers: args.droppableContainers.filter(isColumn),
    pointerCoordinates: point,
  });
  if (!column) return [];

  const [next] = args.droppableContainers
    .filter(({ data }) => data.current?.status === column.id)
    .flatMap(({ id }) => {
      const rect = args.droppableRects.get(id);
      return rect ? [{ id, top: rect.top, height: rect.height }] : [];
    })
    .filter(({ top, height }) => point.y < top + height / 2)
    .sort((a, b) => a.top - b.top);
  return [next ? { id: next.id } : column];
};

/** The ids to stop at in a column, without the one that changes nothing. */
function listStops(
  tasks: Task[],
  status: TaskStatus,
  activeId: UniqueIdentifier,
): UniqueIdentifier[] {
  const ids = tasks
    .filter((task) => task.status === status)
    .map((task) => task.id);
  const activeIndex = ids.indexOf(String(activeId));
  return [...ids, status].filter(
    (_, index) => activeIndex < 0 || index !== activeIndex + 1,
  );
}

/** Up and down go through the places one by one, left and right by column. */
export function moveByPlace(tasks: Task[]): KeyboardCoordinateGetter {
  return (event, { active, context: { over, droppableRects } }) => {
    const vertical = VERTICAL_STEPS[event.code];
    const horizontal = HORIZONTAL_STEPS[event.code];
    if ((!vertical && !horizontal) || !over) return;
    event.preventDefault();

    const columns = TASK_STATUSES.map((status) =>
      listStops(tasks, status, active),
    );
    const columnIndex = columns.findIndex((stops) => stops.includes(over.id));
    if (columnIndex < 0) return;

    if (vertical) {
      const stops = columns.flat();
      return locate(stops[stops.indexOf(over.id) + vertical]);
    }
    const stops = columns[columnIndex + horizontal];
    const row = columns[columnIndex].indexOf(over.id);
    return locate(stops?.[Math.min(row, stops.length - 1)]);

    function locate(id: UniqueIdentifier | undefined) {
      const rect = id === undefined ? undefined : droppableRects.get(id);
      if (!rect) return;
      const status = findStatus(id);
      if (!status) return { x: rect.left, y: rect.top };

      const last = tasks.findLast((task) => task.status === status);
      const lastRect = last && droppableRects.get(last.id);
      return lastRect
        ? { x: lastRect.left, y: lastRect.bottom }
        : { x: rect.left + COLUMN_INSET, y: rect.top + COLUMN_INSET };
    }
  };
}

export const SCREEN_READER_INSTRUCTIONS = {
  draggable:
    "スペースキーか Enter キーで持ち上げ、上下の矢印キーで順番、左右の矢印キーで列を選び、もう一度スペースキーか Enter キーで置きます。Esc キーで取り消します。",
};

export function buildAnnouncements(tasks: Task[]): Announcements {
  const describe = (id: UniqueIdentifier) =>
    `「${tasks.find((task) => task.id === id)?.title ?? "タスク"}」`;
  const describePlace = (id: UniqueIdentifier, place: TaskPlace) => {
    const rank = placeTask(tasks, String(id), place)
      .filter((task) => task.status === place.status)
      .findIndex((task) => task.id === id);
    return `${TASK_STATUS_LABELS[place.status]} の${rank + 1}番目`;
  };

  return {
    onDragStart: ({ active }) => `${describe(active.id)}を持ち上げました。`,
    onDragOver: ({ active, over }) => {
      const place = findPlace(tasks, over?.id);
      return place
        ? `${describe(active.id)}は ${describePlace(active.id, place)}にあります。`
        : `${describe(active.id)}は列の外にあります。`;
    },
    onDragEnd: ({ active, over }) => {
      const place = findPlace(tasks, over?.id);
      return place && placeTask(tasks, String(active.id), place) !== tasks
        ? `${describe(active.id)}を ${describePlace(active.id, place)}に移動しました。`
        : `${describe(active.id)}を元の位置に置きました。`;
    },
    onDragCancel: ({ active }) =>
      `${describe(active.id)}の移動を取り消しました。`,
  };
}
