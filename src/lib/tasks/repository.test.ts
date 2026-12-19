// @vitest-environment node
import { afterEach, beforeEach, expect, test } from "vitest";
import {
  createTask,
  deleteTask,
  listTasks,
  moveTask,
  updateTask,
} from "@/lib/tasks/repository";
import type { TaskInput } from "@/lib/tasks/task";
import {
  buildTask,
  jsonResponse,
  permissionDenied,
  sentRequest,
  stubSupabaseFetch,
  unstubSupabaseFetch,
} from "@/test/supabase";

const input: TaskInput = {
  title: "牛乳を買う",
  description: "2本",
  status: "in_progress",
};
const { id } = buildTask();
let fetchMock: ReturnType<typeof stubSupabaseFetch>;

beforeEach(() => {
  fetchMock = stubSupabaseFetch();
});

afterEach(unstubSupabaseFetch);

test("一覧を取得すると、並び順どおりに要求してタスクを返す", async () => {
  const tasks = [buildTask()];
  fetchMock.mockResolvedValue(jsonResponse(200, tasks));

  expect(await listTasks()).toEqual(tasks);

  const { method, url } = sentRequest(fetchMock);
  expect(method).toBe("GET");
  expect(url.pathname).toBe("/rest/v1/tasks");
  expect(url.searchParams.get("order")).toBe("position.asc");
});

test("タスクが0件なら、空の一覧を返す", async () => {
  fetchMock.mockResolvedValue(jsonResponse(200, []));

  expect(await listTasks()).toEqual([]);
});

test("追加すると、入力値を登録する", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 201 }));

  await createTask(input);

  const { method, url, body } = sentRequest(fetchMock);
  expect(method).toBe("POST");
  expect(url.pathname).toBe("/rest/v1/tasks");
  expect(body).toEqual(input);
});

test("更新すると、指定したIDだけを書き換えてtrueを返す", async () => {
  fetchMock.mockResolvedValue(jsonResponse(200, [{ id }]));

  expect(await updateTask(id, input)).toBe(true);

  const { method, url, body } = sentRequest(fetchMock);
  expect(method).toBe("PATCH");
  expect(url.searchParams.get("id")).toBe(`eq.${id}`);
  expect(body).toEqual(input);
});

test("更新対象が存在しなければ、falseを返す", async () => {
  fetchMock.mockResolvedValue(jsonResponse(200, []));

  expect(await updateTask(id, input)).toBe(false);
});

test.each([
  ["別のタスクの前", "22222222-2222-4222-8222-222222222222"],
  ["末尾", null],
])("%sに移動すると、ステータスと移動先を渡してtrueを返す", async (_, beforeId) => {
  fetchMock.mockResolvedValue(jsonResponse(200, true));

  expect(await moveTask(id, { status: "done", beforeId })).toBe(true);

  const { method, url, body } = sentRequest(fetchMock);
  expect(method).toBe("POST");
  expect(url.pathname).toBe("/rest/v1/rpc/move_task");
  expect(body).toEqual({
    task_id: id,
    new_status: "done",
    ...(beforeId && { before_id: beforeId }),
  });
});

test("移動対象が存在しなければ、falseを返す", async () => {
  fetchMock.mockResolvedValue(jsonResponse(200, false));

  expect(await moveTask(id, { status: "done", beforeId: null })).toBe(false);
});

test("削除すると、指定したIDだけを削除する", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

  await deleteTask(id);

  const { method, url } = sentRequest(fetchMock);
  expect(method).toBe("DELETE");
  expect(url.searchParams.get("id")).toBe(`eq.${id}`);
});

test.each([
  ["一覧取得", () => listTasks()],
  ["追加", () => createTask(input)],
  ["更新", () => updateTask(id, input)],
  ["移動", () => moveTask(id, { status: "done", beforeId: null })],
  ["削除", () => deleteTask(id)],
])("%sでDBがエラーを返したら、原因を含む例外を投げる", async (_, run) => {
  fetchMock.mockResolvedValue(permissionDenied());

  await expect(run()).rejects.toThrow("permission denied");
});
