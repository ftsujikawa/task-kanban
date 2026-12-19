import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { TaskCard } from "@/components/tasks/task-card";
import { buildTask } from "@/test/supabase";

test("説明のあるタスクを渡すと、タイトルと説明を表示する", () => {
  render(
    <TaskCard
      task={buildTask({ title: "買い物", description: "牛乳と卵" })}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
    />,
  );

  expect(screen.getByRole("heading", { name: "買い物" })).toBeInTheDocument();
  expect(screen.getByText("牛乳と卵")).toBeInTheDocument();
});

test("説明が空なら、説明の段落を表示しない", () => {
  render(
    <TaskCard
      task={buildTask({ description: "" })}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
    />,
  );

  expect(screen.queryByRole("paragraph")).not.toBeInTheDocument();
});

test("編集ボタンを押すと、対象のタスクと押したボタンを編集側だけに伝える", async () => {
  const task = buildTask({ title: "買い物" });
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  render(<TaskCard task={task} onEdit={onEdit} onDelete={onDelete} />);

  const button = screen.getByRole("button", { name: "「買い物」を編集" });
  await userEvent.click(button);

  expect(onEdit).toHaveBeenCalledExactlyOnceWith(task, button);
  expect(onDelete).not.toHaveBeenCalled();
});

test("削除ボタンを押すと、対象のタスクと押したボタンを削除側だけに伝える", async () => {
  const task = buildTask({ title: "買い物" });
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  render(<TaskCard task={task} onEdit={onEdit} onDelete={onDelete} />);

  const button = screen.getByRole("button", { name: "「買い物」を削除" });
  await userEvent.click(button);

  expect(onDelete).toHaveBeenCalledExactlyOnceWith(task, button);
  expect(onEdit).not.toHaveBeenCalled();
});
