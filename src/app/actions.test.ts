// @vitest-environment node
import { refresh } from "next/cache";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { addTask, editTask, removeTask } from "@/app/actions";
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
  ["削除", () => removeTask("not-a-uuid")],
  ["削除(文字列以外)", () => removeTask({ id })],
])("不正なIDで%sすると、通信せずに失敗を返す", async (_, run) => {
  expect(await run()).toEqual({ ok: false, message: expect.any(String) });
  expect(fetchMock).not.toHaveBeenCalled();
});

test("編集対象が既に削除されていたら、その旨を返して一覧を更新する", async () => {
  fetchMock.mockResolvedValue(jsonResponse(200, []));

  expect(await editTask(id, input)).toEqual({
    ok: false,
    message: expect.stringContaining("見つかりません"),
  });
  expect(refresh).toHaveBeenCalledOnce();
});

test.each([
  ["追加", () => addTask(input)],
  ["編集", () => editTask(id, input)],
  ["削除", () => removeTask(id)],
])("%s中にDBエラーが起きたら、詳細を伏せて失敗を返す", async (_, run) => {
  fetchMock.mockResolvedValue(permissionDenied());

  const result = await run();

  expect(result).toEqual({ ok: false, message: expect.any(String) });
  expect(JSON.stringify(result)).not.toContain("permission denied");
  expect(console.error).toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
});
