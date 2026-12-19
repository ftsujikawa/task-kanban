import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { addTask, editTask, removeTask } from "@/app/actions";
import { TaskBoard } from "@/components/tasks/task-board";
import type { TaskActionResult } from "@/lib/tasks/task";
import { buildTask } from "@/test/supabase";

// Server Actions are a network boundary for the browser.
vi.mock("@/app/actions", () => ({
  addTask: vi.fn(),
  editTask: vi.fn(),
  removeTask: vi.fn(),
}));

beforeEach(() => {
  for (const action of [addTask, editTask, removeTask]) {
    vi.mocked(action).mockReset().mockResolvedValue({ ok: true });
  }
});

const column = (name: string) => within(screen.getByRole("region", { name }));
const queryDialog = () =>
  screen.queryByRole("dialog") ?? screen.queryByRole("alertdialog");
const dialog = () =>
  within(queryDialog() ?? screen.getByRole("dialog"));
const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));
const clickInDialog = (name: string) =>
  userEvent.click(dialog().getByRole("button", { name }));
const expectDialogClosed = () =>
  waitFor(() => expect(queryDialog()).not.toBeInTheDocument());

test("ステータスの異なるタスクがあると、それぞれの列に表示する", () => {
  render(
    <TaskBoard
      tasks={[
        buildTask({ id: "1", title: "買い物", description: "牛乳と卵" }),
        buildTask({ id: "2", title: "掃除", status: "in_progress" }),
        buildTask({ id: "3", title: "洗濯", status: "done" }),
      ]}
    />,
  );

  expect(column("Todo").getByText("買い物")).toBeInTheDocument();
  expect(column("Todo").getByText("牛乳と卵")).toBeInTheDocument();
  expect(column("In Progress").getByText("掃除")).toBeInTheDocument();
  expect(column("Done").getByText("洗濯")).toBeInTheDocument();
  expect(column("Todo").queryByText("掃除")).not.toBeInTheDocument();
});

test("タスクが0件なら、すべての列に空の表示を出す", () => {
  render(<TaskBoard tasks={[]} />);

  expect(screen.getAllByText("タスクはありません")).toHaveLength(3);
});

test("追加フォームを送信すると、入力値を保存してフォームを閉じる", async () => {
  render(<TaskBoard tasks={[]} />);

  await click("タスクを追加");
  expect(dialog().getByLabelText("ステータス")).toHaveValue("todo");
  await userEvent.type(dialog().getByLabelText(/タイトル/), "買い物");
  await userEvent.type(dialog().getByLabelText(/説明/), "牛乳");
  await userEvent.selectOptions(dialog().getByLabelText("ステータス"), "Done");
  await clickInDialog("追加");

  await expectDialogClosed();
  expect(addTask).toHaveBeenCalledExactlyOnceWith({
    title: "買い物",
    description: "牛乳",
    status: "done",
  });
});

test("タイトルが空のまま送信すると、保存せずにエラーを表示する", async () => {
  render(<TaskBoard tasks={[]} />);

  await click("タスクを追加");
  await clickInDialog("追加");

  const title = dialog().getByLabelText(/タイトル/);
  expect(title).toBeInvalid();
  expect(title).toHaveAccessibleDescription(/入力してください/);
  expect(addTask).not.toHaveBeenCalled();
});

test("保存に失敗すると、入力内容を残してエラーを表示する", async () => {
  vi.mocked(addTask).mockResolvedValue({
    ok: false,
    message: "保存できませんでした",
  });
  render(<TaskBoard tasks={[]} />);

  await click("タスクを追加");
  await userEvent.type(dialog().getByLabelText(/タイトル/), "買い物");
  await clickInDialog("追加");

  expect(await dialog().findByRole("alert")).toHaveTextContent(
    "保存できませんでした",
  );
  expect(dialog().getByLabelText(/タイトル/)).toHaveValue("買い物");
});

test("保存時に通信できないと、入力内容を残してエラーを表示する", async () => {
  vi.mocked(addTask).mockRejectedValue(new TypeError("fetch failed"));
  render(<TaskBoard tasks={[]} />);

  await click("タスクを追加");
  await userEvent.type(dialog().getByLabelText(/タイトル/), "買い物");
  await clickInDialog("追加");

  expect(await dialog().findByRole("alert")).toHaveTextContent("通信");
  expect(dialog().getByLabelText(/タイトル/)).toHaveValue("買い物");
});

test("保存中は、ボタンを押せなくして二重送信を防ぐ", async () => {
  const pending = Promise.withResolvers<TaskActionResult>();
  vi.mocked(addTask).mockReturnValue(pending.promise);
  render(<TaskBoard tasks={[]} />);

  await click("タスクを追加");
  await userEvent.type(dialog().getByLabelText(/タイトル/), "買い物");
  await clickInDialog("追加");

  for (const button of dialog().getAllByRole("button")) {
    expect(button).toBeDisabled();
  }
  pending.resolve({ ok: true });
  await expectDialogClosed();
  expect(addTask).toHaveBeenCalledOnce();
});

test("追加をキャンセルすると、保存せずに閉じ、次に開いたとき入力は空になる", async () => {
  render(<TaskBoard tasks={[]} />);

  await click("タスクを追加");
  await userEvent.type(dialog().getByLabelText(/タイトル/), "買い物");
  await clickInDialog("キャンセル");

  await expectDialogClosed();
  expect(addTask).not.toHaveBeenCalled();
  await click("タスクを追加");
  expect(dialog().getByLabelText(/タイトル/)).toHaveValue("");
});

test("入力中に Esc を押すと、保存せずに閉じて追加ボタンにフォーカスを戻す", async () => {
  render(<TaskBoard tasks={[]} />);

  await click("タスクを追加");
  await userEvent.type(dialog().getByLabelText(/タイトル/), "買い物");
  await userEvent.keyboard("{Escape}");

  await expectDialogClosed();
  expect(addTask).not.toHaveBeenCalled();
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "タスクを追加" })).toHaveFocus(),
  );
});

test("保存中に Esc を押しても、フォームを閉じない", async () => {
  const pending = Promise.withResolvers<TaskActionResult>();
  vi.mocked(addTask).mockReturnValue(pending.promise);
  render(<TaskBoard tasks={[]} />);

  await click("タスクを追加");
  await userEvent.type(dialog().getByLabelText(/タイトル/), "買い物");
  await clickInDialog("追加");
  await userEvent.keyboard("{Escape}");

  expect(dialog().getByLabelText(/タイトル/)).toHaveValue("買い物");
  pending.resolve({ ok: true });
  await expectDialogClosed();
});

test("入力中にフォームの外側を押しても、入力内容を残して開いたままにする", async () => {
  render(<TaskBoard tasks={[]} />);

  await click("タスクを追加");
  await userEvent.type(dialog().getByLabelText(/タイトル/), "買い物");
  await userEvent.click(document.body);

  expect(dialog().getByLabelText(/タイトル/)).toHaveValue("買い物");
});

test("削除をキャンセルすると、押した削除ボタンにフォーカスを戻す", async () => {
  render(<TaskBoard tasks={[buildTask({ title: "買い物" })]} />);

  await click("「買い物」を削除");
  await clickInDialog("キャンセル");

  await expectDialogClosed();
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "「買い物」を削除" }),
    ).toHaveFocus(),
  );
});

test("編集を開くと現在の値が入り、変更して保存すると対象のタスクを更新する", async () => {
  const task = buildTask({ title: "買い物", description: "牛乳" });
  render(<TaskBoard tasks={[task]} />);

  await click("「買い物」を編集");
  const title = dialog().getByLabelText(/タイトル/);
  expect(title).toHaveValue("買い物");
  expect(dialog().getByLabelText(/説明/)).toHaveValue("牛乳");
  await userEvent.clear(title);
  await userEvent.type(title, "掃除");
  await clickInDialog("保存");

  await expectDialogClosed();
  expect(editTask).toHaveBeenCalledExactlyOnceWith(task.id, { title: "掃除" });
});

test("編集中に他の人がステータスと説明を変えていても、自分が変えたタイトルだけを送る", async () => {
  const task = buildTask({ title: "買い物", description: "牛乳" });
  const { rerender } = render(<TaskBoard tasks={[task]} />);

  await click("「買い物」を編集");
  rerender(
    <TaskBoard tasks={[{ ...task, description: "卵", status: "done" }]} />,
  );
  await userEvent.type(dialog().getByLabelText(/タイトル/), "メモ");
  await clickInDialog("保存");

  await expectDialogClosed();
  expect(editTask).toHaveBeenCalledExactlyOnceWith(task.id, {
    title: "買い物メモ",
  });
});

test("説明を空にして保存すると、空の説明を送る", async () => {
  const task = buildTask({ title: "買い物", description: "牛乳" });
  render(<TaskBoard tasks={[task]} />);

  await click("「買い物」を編集");
  await userEvent.clear(dialog().getByLabelText(/説明/));
  await clickInDialog("保存");

  await expectDialogClosed();
  expect(editTask).toHaveBeenCalledExactlyOnceWith(task.id, {
    description: "",
  });
});

test.each([
  ["何も変えずに", ""],
  ["末尾に空白だけを足して", "  "],
])("%s保存すると、通信せずに閉じる", async (_, added) => {
  render(<TaskBoard tasks={[buildTask({ title: "買い物" })]} />);

  await click("「買い物」を編集");
  if (added) await userEvent.type(dialog().getByLabelText(/タイトル/), added);
  await clickInDialog("保存");

  await expectDialogClosed();
  expect(editTask).not.toHaveBeenCalled();
});

test.each([
  ["todo", "In Progress", "in_progress"],
  ["in_progress", "Done", "done"],
  ["done", "In Progress", "in_progress"],
  ["in_progress", "Todo", "todo"],
] as const)(
  "ステータスを %s から %s に変えて保存すると、新しいステータスを送る",
  async (from, label, to) => {
    const task = buildTask({ title: "買い物", status: from });
    render(<TaskBoard tasks={[task]} />);

    await click("「買い物」を編集");
    await userEvent.selectOptions(dialog().getByLabelText("ステータス"), label);
    await clickInDialog("保存");

    await expectDialogClosed();
    expect(editTask).toHaveBeenCalledWith(
      task.id,
      expect.objectContaining({ status: to }),
    );
  },
);

test("削除を押すと、確認するまで削除せず、キャンセルすると残る", async () => {
  render(<TaskBoard tasks={[buildTask({ title: "買い物" })]} />);

  await click("「買い物」を削除");
  expect(screen.getByRole("alertdialog")).toHaveTextContent("買い物");
  expect(removeTask).not.toHaveBeenCalled();
  await clickInDialog("キャンセル");

  await expectDialogClosed();
  expect(removeTask).not.toHaveBeenCalled();
  expect(screen.getByText("買い物")).toBeInTheDocument();
});

test("削除を確定すると、対象のタスクだけを削除して閉じる", async () => {
  render(
    <TaskBoard
      tasks={[
        buildTask({ id: "1", title: "買い物" }),
        buildTask({ id: "2", title: "掃除" }),
      ]}
    />,
  );

  await click("「掃除」を削除");
  await clickInDialog("削除");

  await expectDialogClosed();
  expect(removeTask).toHaveBeenCalledExactlyOnceWith("2");
});

test("削除に失敗すると、確認ダイアログにエラーを表示する", async () => {
  vi.mocked(removeTask).mockResolvedValue({
    ok: false,
    message: "削除できませんでした",
  });
  render(<TaskBoard tasks={[buildTask({ title: "買い物" })]} />);

  await click("「買い物」を削除");
  await clickInDialog("削除");

  expect(await dialog().findByRole("alert")).toHaveTextContent(
    "削除できませんでした",
  );
});

test("ステータスを変えてカードが別の列に移ると、移動先の編集ボタンにフォーカスする", async () => {
  const pending = Promise.withResolvers<TaskActionResult>();
  vi.mocked(editTask).mockReturnValue(pending.promise);
  const task = buildTask({ title: "買い物" });
  const { rerender } = render(<TaskBoard tasks={[task]} />);

  await click("「買い物」を編集");
  await userEvent.selectOptions(
    dialog().getByLabelText("ステータス"),
    "In Progress",
  );
  await clickInDialog("保存");
  rerender(<TaskBoard tasks={[{ ...task, status: "in_progress" }]} />);
  pending.resolve({ ok: true });

  await expectDialogClosed();
  await waitFor(() =>
    expect(
      column("In Progress").getByRole("button", { name: "「買い物」を編集" }),
    ).toHaveFocus(),
  );
});

test("削除してカードが消えると、元の列の見出しにフォーカスする", async () => {
  const pending = Promise.withResolvers<TaskActionResult>();
  vi.mocked(removeTask).mockReturnValue(pending.promise);
  const task = buildTask({ title: "買い物", status: "done" });
  const { rerender } = render(<TaskBoard tasks={[task]} />);

  await click("「買い物」を削除");
  await clickInDialog("削除");
  rerender(<TaskBoard tasks={[]} />);
  pending.resolve({ ok: true });

  await expectDialogClosed();
  await waitFor(() =>
    expect(screen.getByRole("heading", { name: "Done" })).toHaveFocus(),
  );
});

test("編集中に他の人がタスクを削除していると、閉じたとき元の列の見出しにフォーカスする", async () => {
  const { rerender } = render(
    <TaskBoard tasks={[buildTask({ title: "買い物" })]} />,
  );

  await click("「買い物」を編集");
  rerender(<TaskBoard tasks={[]} />);
  await clickInDialog("キャンセル");

  await expectDialogClosed();
  await waitFor(() =>
    expect(screen.getByRole("heading", { name: "Todo" })).toHaveFocus(),
  );
});

test("サーバーから新しい一覧を受け取ると、追加・移動・削除が表示に反映される", () => {
  const { rerender } = render(
    <TaskBoard
      tasks={[
        buildTask({ id: "1", title: "買い物" }),
        buildTask({ id: "2", title: "掃除" }),
      ]}
    />,
  );

  rerender(
    <TaskBoard
      tasks={[
        buildTask({ id: "1", title: "買い物", status: "done" }),
        buildTask({ id: "3", title: "洗濯" }),
      ]}
    />,
  );

  expect(column("Done").getByText("買い物")).toBeInTheDocument();
  expect(column("Todo").getByText("洗濯")).toBeInTheDocument();
  expect(screen.queryByText("掃除")).not.toBeInTheDocument();
});
