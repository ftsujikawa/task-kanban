import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { TaskList } from "@/app/task-list";
import {
  buildTask,
  jsonResponse,
  permissionDenied,
  stubSupabaseFetch,
  unstubSupabaseFetch,
} from "@/test/supabase";

// Both only work inside a running Next.js server.
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

let fetchMock: ReturnType<typeof stubSupabaseFetch>;

beforeEach(() => {
  fetchMock = stubSupabaseFetch();
});

afterEach(() => {
  vi.restoreAllMocks();
  unstubSupabaseFetch();
});

test("一覧を取得できると、タスクを表示する", async () => {
  fetchMock.mockResolvedValue(
    jsonResponse(200, [buildTask({ title: "買い物" })]),
  );

  render(await TaskList());

  expect(screen.getByText("買い物")).toBeInTheDocument();
});

test("一覧を取得できないと、詳細を伏せてエラーを表示する", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockResolvedValue(permissionDenied());

  render(await TaskList());

  expect(screen.getByRole("alert")).toHaveTextContent("読み込めませんでした");
  expect(screen.getByRole("alert")).not.toHaveTextContent("permission denied");
  expect(console.error).toHaveBeenCalled();
});
