// @vitest-environment node
import { refresh } from "next/cache";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { addTask, editTask, moveTask, removeTask } from "@/app/actions";
import {
  buildTask,
  jsonResponse,
  permissionDenied,
  sentRequest,
  stubSupabaseFetch,
  unstubSupabaseFetch,
} from "@/test/supabase";

vi.mock("next/cache", () => ({ refresh: vi.fn() }));

const input = { title: "牛乳を買う", description: "", status: "todo" };
const { id } = buildTask();
const otherId = "22222222-2222-4222-8222-222222222222";
let fetchMock: ReturnType<typeof stubSupabaseFetch>;

beforeEach(() => {
  vi.mocked(refresh).mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock = stubSupabaseFetch();
});

afterEach(() => {
  vi.restoreAllMocks();
  unstubSupabaseFetch();
});

test("正しい入力で追加すると、保存して一覧を更新する", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 201 }));

  expect(await addTask(input)).toEqual({ ok: true });

  expect(sentRequest(fetchMock).body).toEqual(input);
  expect(refresh).toHaveBeenCalledOnce();
});

test("正しい入力で編集すると、保存して一覧を更新する", async () => {
  fetchMock.mockResolvedValue(jsonResponse(200, [{ id }]));

  expect(await editTask(id, input)).toEqual({ ok: true });

  expect(refresh).toHaveBeenCalledOnce();
});

test("一部の項目だけで編集すると、その項目だけを保存する", async () => {
  fetchMock.mockResolvedValue(jsonResponse(200, [{ id }]));

  expect(await editTask(id, { title: " 卵を買う " })).toEqual({ ok: true });

  expect(sentRequest(fetchMock).body).toEqual({ title: "卵を買う" });
});

test.each([{}, { title: undefined }, { id: "other" }, null, "text"])(
  "編集できる項目を含まない %j で編集すると、通信せずに失敗を返す",
  async (changes) => {
    expect(await editTask(id, changes)).toMatchObject({ ok: false });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  },
);

test.each([
  ["別のタスクの前", otherId, { before_id: otherId }],
  ["末尾", null, {}],
])("%sに移動すると、位置を保存して一覧を更新する", async (_, beforeId, sent) => {
  fetchMock.mockResolvedValue(jsonResponse(200, true));

  expect(await moveTask(id, "done", beforeId)).toEqual({ ok: true });

  expect(sentRequest(fetchMock).body).toEqual({
    task_id: id,
    new_status: "done",
    ...sent,
  });
  expect(refresh).toHaveBeenCalledOnce();
});

test.each(["", "archived", null, { status: "done" }])(
  "不正なステータス %j に移動すると、通信せずに失敗を返す",
  async (status) => {
    expect(await moveTask(id, status, null)).toEqual({
      ok: false,
      message: expect.any(String),
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  },
);

test("削除すると、一覧を更新する", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

  expect(await removeTask(id)).toEqual({ ok: true });

  expect(refresh).toHaveBeenCalledOnce();
});

test.each([
  ["追加", () => addTask({ ...input, title: " " })],
  ["編集", () => editTask(id, { ...input, title: " " })],
])("タイトルが空のまま%sすると、通信せずに項目のエラーを返す", async (_, run) => {
  expect(await run()).toMatchObject({
    ok: false,
    fieldErrors: { title: expect.any(String) },
  });
  expect(fetchMock).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
});

test.each([
  ["編集", () => editTask("not-a-uuid", input)],
  ["移動", () => moveTask("not-a-uuid", "done", null)],
  ["移動(移動先)", () => moveTask(id, "done", "not-a-uuid")],
  ["移動(移動先が文字列以外)", () => moveTask(id, "done", { id })],
  ["削除", () => removeTask("not-a-uuid")],
  ["削除(文字列以外)", () => removeTask({ id })],
])("不正なIDで%sすると、通信せずに失敗を返す", async (_, run) => {
  expect(await run()).toEqual({ ok: false, message: expect.any(String) });
  expect(fetchMock).not.toHaveBeenCalled();
});

test.each([
  ["編集", [], () => editTask(id, input)],
  ["移動", false, () => moveTask(id, "done", null)],
])("%s対象が既に削除されていたら、その旨を返して一覧を更新する", async (_, body, run) => {
  fetchMock.mockResolvedValue(jsonResponse(200, body));

  expect(await run()).toEqual({
    ok: false,
    message: expect.stringContaining("見つかりません"),
  });
  expect(refresh).toHaveBeenCalledOnce();
});

test.each([
  ["追加", () => addTask(input)],
  ["編集", () => editTask(id, input)],
  ["移動", () => moveTask(id, "done", null)],
  ["削除", () => removeTask(id)],
])("%s中にDBエラーが起きたら、詳細を伏せて失敗を返す", async (_, run) => {
  fetchMock.mockResolvedValue(permissionDenied());

  const result = await run();

  expect(result).toEqual({ ok: false, message: expect.any(String) });
  expect(JSON.stringify(result)).not.toContain("permission denied");
  expect(console.error).toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
});
