import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { TaskFields } from "@/components/tasks/task-fields";
import { buildTask } from "@/test/supabase";

test("タスクを渡さないと、空の入力欄と Todo を表示する", () => {
  render(<TaskFields />);

  expect(screen.getByLabelText(/タイトル/)).toHaveValue("");
  expect(screen.getByLabelText(/説明/)).toHaveValue("");
  expect(screen.getByLabelText("ステータス")).toHaveValue("todo");
});

test("タスクを渡すと、現在の値を入力欄に表示する", () => {
  render(
    <TaskFields
      task={buildTask({
        title: "買い物",
        description: "牛乳",
        status: "done",
      })}
    />,
  );

  expect(screen.getByLabelText(/タイトル/)).toHaveValue("買い物");
  expect(screen.getByLabelText(/説明/)).toHaveValue("牛乳");
  expect(screen.getByLabelText("ステータス")).toHaveValue("done");
});

test.each([
  ["title", /タイトル/],
  ["description", /説明/],
  ["status", "ステータス"],
] as const)(
  "%s のエラーを渡すと、その入力欄だけをエラーにして内容を関連付ける",
  (name, label) => {
    render(<TaskFields errors={{ [name]: "入力エラー" }} />);

    const control = screen.getByLabelText(label);
    expect(control).toBeInvalid();
    expect(control).toHaveAccessibleDescription("入力エラー");
    const others = [
      screen.getByLabelText(/タイトル/),
      screen.getByLabelText(/説明/),
      screen.getByLabelText("ステータス"),
    ].filter((element) => element !== control);
    for (const other of others) expect(other).toBeValid();
  },
);
