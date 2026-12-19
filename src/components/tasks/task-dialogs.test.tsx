import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { TaskDialogs } from "@/components/tasks/task-dialogs";
import { buildTask } from "@/test/supabase";

// Server Actions are a network boundary for the browser.
vi.mock("@/app/actions", () => ({
  addTask: vi.fn(),
  editTask: vi.fn(),
  removeTask: vi.fn(),
}));

const opener = document.createElement("button");
const task = buildTask({ title: "買い物" });

test("開くダイアログがなければ、何も表示しない", () => {
  render(<TaskDialogs openDialog={null} onClosed={vi.fn()} />);

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
});

test("追加を指定すると、空の追加フォームを表示する", () => {
  render(
    <TaskDialogs openDialog={{ type: "add", opener }} onClosed={vi.fn()} />,
  );

  expect(
    screen.getByRole("dialog", { name: "タスクを追加" }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText(/タイトル/)).toHaveValue("");
});

test("編集を指定すると、対象の値が入った編集フォームを表示する", () => {
  render(
    <TaskDialogs
      openDialog={{ type: "edit", task, opener }}
      onClosed={vi.fn()}
    />,
  );

  expect(
    screen.getByRole("dialog", { name: "タスクを編集" }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText(/タイトル/)).toHaveValue("買い物");
});

test("削除を指定すると、対象の名前を含む確認を表示する", () => {
  render(
    <TaskDialogs
      openDialog={{ type: "delete", task, opener }}
      onClosed={vi.fn()}
    />,
  );

  expect(
    screen.getByRole("alertdialog", { name: "タスクを削除" }),
  ).toHaveTextContent("買い物");
});

test("キャンセルすると、閉じ終わったことを1回だけ伝える", async () => {
  const onClosed = vi.fn();
  render(
    <TaskDialogs openDialog={{ type: "add", opener }} onClosed={onClosed} />,
  );

  await userEvent.click(screen.getByRole("button", { name: "キャンセル" }));

  await waitFor(() => expect(onClosed).toHaveBeenCalledOnce());
});
