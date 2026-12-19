import { render, screen } from "@testing-library/react";
import { prerender } from "react-dom/static";
import { afterEach, expect, test, vi } from "vitest";
import Home from "@/app/page";
import {
  buildTask,
  jsonResponse,
  stubSupabaseFetch,
  unstubSupabaseFetch,
} from "@/test/supabase";

// Both only work inside a running Next.js server.
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

afterEach(unstubSupabaseFetch);

test("ページを開くと、見出しとタスクの一覧を表示する", async () => {
  stubSupabaseFetch().mockResolvedValue(
    jsonResponse(200, [buildTask({ title: "買い物" })]),
  );

  // The server renderer is needed because the list is an async component.
  const { prelude } = await prerender(<Home />);
  const html = await new Response(prelude).text();
  render(<div dangerouslySetInnerHTML={{ __html: html }} />);

  expect(
    screen.getByRole("heading", { level: 1, name: "タスク管理カンバン" }),
  ).toBeInTheDocument();
  expect(screen.getByText("買い物")).toBeInTheDocument();
});
