import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { TaskBoardToolbar } from "@/components/tasks/task-board-toolbar";

test.each([0, 1, 12])("タスクが %i 件なら、その件数を表示する", (count) => {
  render(<TaskBoardToolbar taskCount={count} onAdd={vi.fn()} />);

  expect(screen.getByText(`全${count}件のタスク`)).toBeInTheDocument();
});

test("追加ボタンを押すと、押したボタンを伝える", async () => {
  const onAdd = vi.fn();
  render(<TaskBoardToolbar taskCount={0} onAdd={onAdd} />);

  const button = screen.getByRole("button", { name: "タスクを追加" });
  await userEvent.click(button);

  expect(onAdd).toHaveBeenCalledExactlyOnceWith(button);
});
