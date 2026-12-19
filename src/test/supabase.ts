import { vi } from "vitest";
import type { Task } from "@/lib/tasks/task";

/** Replaces the network boundary so the real Supabase client can run in tests. */
export function stubSupabaseFetch() {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  return fetchMock;
}

export function unstubSupabaseFetch() {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
}

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function permissionDenied(): Response {
  return jsonResponse(403, {
    code: "42501",
    details: null,
    hint: null,
    message: "permission denied for table tasks",
  });
}

export function sentRequest(fetchMock: ReturnType<typeof stubSupabaseFetch>) {
  const [input, init] = fetchMock.mock.calls[0];
  const url = new URL(input instanceof Request ? input.url : input);
  const body: unknown =
    typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
  return { method: init?.method, url, body };
}

export function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    title: "牛乳を買う",
    description: "",
    status: "todo",
    created_at: "2026-12-19T00:00:00+00:00",
    position: 1,
    ...overrides,
  };
}
