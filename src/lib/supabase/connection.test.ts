// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { checkSupabaseConnection } from "@/lib/supabase/connection";

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(status: number, body: object): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("確認用テーブルが存在しないという応答なら、接続成功を返す", async () => {
  fetchMock.mockResolvedValue(
    jsonResponse(404, {
      code: "PGRST205",
      details: null,
      hint: null,
      message: "Could not find the table in the schema cache",
    }),
  );

  expect(await checkSupabaseConnection()).toEqual({ ok: true });
});

test("APIキーが無効なら、理由付きで接続失敗を返す", async () => {
  fetchMock.mockResolvedValue(
    jsonResponse(401, { message: "Invalid API key" }),
  );

  expect(await checkSupabaseConnection()).toEqual({
    ok: false,
    reason: "Invalid API key",
  });
});

test("ネットワークエラーなら、例外を投げずに接続失敗を返す", async () => {
  fetchMock.mockRejectedValue(new TypeError("fetch failed"));

  expect(await checkSupabaseConnection()).toEqual({
    ok: false,
    reason: expect.stringContaining("fetch failed"),
  });
});

test.each([
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
])("%s が空なら、通信せずに変数名を含む接続失敗を返す", async (name) => {
  vi.stubEnv(name, "");

  expect(await checkSupabaseConnection()).toEqual({
    ok: false,
    reason: expect.stringContaining(name),
  });
  expect(fetchMock).not.toHaveBeenCalled();
});

test("URLの形式が不正なら、例外を投げずに接続失敗を返す", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "not-a-url");

  expect(await checkSupabaseConnection()).toEqual({
    ok: false,
    reason: expect.any(String),
  });
  expect(fetchMock).not.toHaveBeenCalled();
});
