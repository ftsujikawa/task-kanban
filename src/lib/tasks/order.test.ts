// @vitest-environment node
import { expect, test } from "vitest";
import { placeTask } from "@/lib/tasks/order";
import { buildTask } from "@/test/supabase";

const tasks = [
  buildTask({ id: "a", status: "todo" }),
  buildTask({ id: "b", status: "done" }),
  buildTask({ id: "c", status: "todo" }),
  buildTask({ id: "d", status: "todo" }),
];

test.each([
  ["先頭の前", "d", "todo", "a", "todo:d,a,c done:b"],
  ["途中", "a", "todo", "d", "todo:c,a,d done:b"],
  ["末尾", "a", "todo", null, "todo:c,d,a done:b"],
  ["別の列の先頭", "c", "done", "b", "todo:a,d done:c,b"],
  ["別の列の末尾", "a", "done", null, "todo:c,d done:b,a"],
  ["空の列", "a", "in_progress", null, "todo:c,d in_progress:a done:b"],
  ["自分の前(元の位置)", "c", "todo", "c", "todo:a,c,d done:b"],
  ["次のカードの前(元の位置)", "c", "todo", "d", "todo:a,c,d done:b"],
  ["末尾のカードを末尾(元の位置)", "d", "todo", null, "todo:a,c,d done:b"],
  ["削除済みのカードの前", "a", "todo", "gone", "todo:c,d,a done:b"],
  ["存在しないカードを末尾", "gone", "todo", null, "todo:a,c,d done:b"],
] as const)("%sに置くと、その順序になる", (_, id, status, beforeId, expected) => {
  const placed = placeTask(tasks, id, { status, beforeId });

  const columns = (["todo", "in_progress", "done"] as const)
    .map((name) => ({
      name,
      ids: placed.filter((task) => task.status === name).map((task) => task.id),
    }))
    .filter(({ ids }) => ids.length > 0);
  expect(columns.map(({ name, ids }) => `${name}:${ids}`).join(" ")).toBe(
    expected,
  );
});

test("移動しても、元の配列は変えない", () => {
  const before = structuredClone(tasks);

  placeTask(tasks, "a", { status: "done", beforeId: "b" });

  expect(tasks).toEqual(before);
});
