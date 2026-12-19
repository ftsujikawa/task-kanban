import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { moveTask } from "@/app/actions";
import { TaskBoard } from "@/components/tasks/task-board";
import type { TaskActionResult } from "@/lib/tasks/task";
import { buildTask } from "@/test/supabase";

// Server Actions are a network boundary for the browser.
vi.mock("@/app/actions", () => ({
  addTask: vi.fn(),
  editTask: vi.fn(),
  moveTask: vi.fn(),
  removeTask: vi.fn(),
}));

const COLUMN_LEFTS: Record<string, number> = {
  Todo: 0,
  "In Progress": 300,
  Done: 600,
};

/** jsdom has no layout, so this places three columns side by side with
 * a card every 90px. */
function fakeRect(this: HTMLElement): DOMRect {
  const heading = this.closest("section")?.querySelector("h2")?.textContent;
  if (heading) {
    const left = COLUMN_LEFTS[heading];
    const item = this.closest("li");
    const index = item ? [...(item.parentElement?.children ?? [])].indexOf(item) : 0;
    return this.matches("section")
      ? new DOMRect(left, 0, 280, 500)
      : new DOMRect(left + 12, 50 + index * 90, 256, 80);
  }
  const overlay = this.closest<HTMLElement>('[style*="left"]');
  const left = Number.parseFloat(overlay?.style.left ?? "0");
  const top = Number.parseFloat(overlay?.style.top ?? "0");
  return new DOMRect(left, top, 256, 80);
}

beforeEach(() => {
  vi.mocked(moveTask).mockReset().mockResolvedValue({ ok: true });
  vi.stubGlobal("DOMRect", FakeDOMRect);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    fakeRect,
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

class FakeDOMRect {
  constructor(
    public x: number,
    public y: number,
    public width: number,
    public height: number,
  ) {}
  get left() {
    return this.x;
  }
  get top() {
    return this.y;
  }
  get right() {
    return this.x + this.width;
  }
  get bottom() {
    return this.y + this.height;
  }
}

/** The pick-up message is soon replaced by the one for the current place. */
const PICKED_UP = /「買い物」(を持ち上げました|は .+ の\d+番目にあります)/;

const column = (name: string) => within(screen.getByRole("region", { name }));
const handle = () => screen.getByRole("button", { name: "「買い物」を移動" });
/** The sensor starts listening for the next key one task later. */
const press = async (key: string) => {
  await userEvent.keyboard(key);
  await new Promise((resolve) => setTimeout(resolve));
};
const pickUp = async () => {
  handle().focus();
  await press("{Enter}");
  await screen.findByText(PICKED_UP);
};
const moveTo = async (key: string, label: string, rank = 1) => {
  await press(key);
  await screen.findByText(`「買い物」は ${label} の${rank}番目にあります。`);
};

test.each([
  ["todo", "{ArrowRight}", "In Progress", "in_progress"],
  ["in_progress", "{ArrowRight}", "Done", "done"],
  ["done", "{ArrowLeft}", "In Progress", "in_progress"],
  ["in_progress", "{ArrowLeft}", "Todo", "todo"],
] as const)(
  "%s のカードをキーボードで %s に動かして離すと、%s に移して保存する",
  async (from, key, label, to) => {
    const task = buildTask({ title: "買い物", status: from });
    const pending = Promise.withResolvers<TaskActionResult>();
    vi.mocked(moveTask).mockReturnValue(pending.promise);
    const { rerender } = render(<TaskBoard tasks={[task]} />);

    await pickUp();
    await moveTo(key, label);
    await press("{Enter}");

    // The card moves before the server answers.
    expect(await column(label).findByText("買い物")).toBeInTheDocument();
    expect(moveTask).toHaveBeenCalledExactlyOnceWith(task.id, to, null);
    rerender(<TaskBoard tasks={[{ ...task, status: to }]} />);
    pending.resolve({ ok: true });
    await waitFor(() => expect(handle()).toHaveFocus());
    expect(column(label).getByText("買い物")).toBeInTheDocument();
  },
);

test("端の列からさらに外側へ動かして離しても、保存しない", async () => {
  render(<TaskBoard tasks={[buildTask({ title: "買い物" })]} />);

  await pickUp();
  await press("{ArrowLeft}");
  await press("{Enter}");

  expect(await screen.findByText(/元の位置に置きました/)).toBeInTheDocument();
  expect(moveTask).not.toHaveBeenCalled();
  expect(column("Todo").getByText("買い物")).toBeInTheDocument();
});

test("移動中に Esc を押すと、保存せずに元の列に残す", async () => {
  render(<TaskBoard tasks={[buildTask({ title: "買い物" })]} />);

  await pickUp();
  await moveTo("{ArrowRight}", "In Progress");
  await press("{Escape}");

  expect(await screen.findByText(/取り消しました/)).toBeInTheDocument();
  expect(moveTask).not.toHaveBeenCalled();
  expect(column("Todo").getByText("買い物")).toBeInTheDocument();
});

test.each([
  [
    "保存に失敗する",
    () =>
      vi.mocked(moveTask).mockResolvedValue({
        ok: false,
        message: "移動できませんでした",
      }),
    "移動できませんでした",
  ],
  [
    "通信できない",
    () => vi.mocked(moveTask).mockRejectedValue(new TypeError("fetch failed")),
    "通信",
  ],
])(
  "移動時に%sと、元の列に戻してエラーを表示し、次の移動で消す",
  async (_, fail, message) => {
    fail();
    render(<TaskBoard tasks={[buildTask({ title: "買い物" })]} />);

    await pickUp();
    await moveTo("{ArrowRight}", "In Progress");
    await press("{Enter}");

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(column("Todo").getByText("買い物")).toBeInTheDocument();
    await waitFor(() => expect(handle()).toHaveFocus());

    await pickUp();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await press("{Escape}");
  },
);

test("カードをマウスで別の列に落とすと、その列に移して保存する", async () => {
  const task = buildTask({ title: "買い物", description: "牛乳" });
  render(<TaskBoard tasks={[task]} />);

  fireEvent.mouseDown(screen.getByText("牛乳"), {
    button: 0,
    clientX: 20,
    clientY: 60,
  });
  fireEvent.mouseMove(document, { clientX: 40, clientY: 60 });
  await screen.findByText(PICKED_UP);
  fireEvent.mouseMove(document, { clientX: 650, clientY: 60 });
  await screen.findByText("「買い物」は Done の1番目にあります。");
  fireEvent.mouseUp(document);

  await waitFor(() =>
    expect(moveTask).toHaveBeenCalledExactlyOnceWith(task.id, "done", null),
  );
});

test("列の外でカードを離すと、保存せずに元の列に残す", async () => {
  render(
    <TaskBoard tasks={[buildTask({ title: "買い物", description: "牛乳" })]} />,
  );

  fireEvent.mouseDown(screen.getByText("牛乳"), {
    button: 0,
    clientX: 20,
    clientY: 60,
  });
  fireEvent.mouseMove(document, { clientX: 40, clientY: 60 });
  await screen.findByText(PICKED_UP);
  fireEvent.mouseMove(document, { clientX: 290, clientY: 60 });
  await screen.findByText(/列の外にあります/);
  fireEvent.mouseUp(document);

  expect(await screen.findByText(/元の位置に置きました/)).toBeInTheDocument();
  expect(moveTask).not.toHaveBeenCalled();
});

test("キーボードで動かしたカードを次にマウスで動かすと、移動ボタンにフォーカスを移さない", async () => {
  const task = buildTask({ title: "買い物", description: "牛乳" });
  const pending = Promise.withResolvers<TaskActionResult>();
  vi.mocked(moveTask).mockReturnValueOnce(pending.promise);
  const { rerender } = render(<TaskBoard tasks={[task]} />);
  await pickUp();
  await moveTo("{ArrowRight}", "In Progress");
  await press("{Enter}");
  rerender(<TaskBoard tasks={[{ ...task, status: "in_progress" }]} />);
  pending.resolve({ ok: true });
  await waitFor(() => expect(handle()).toHaveFocus());

  handle().blur();
  fireEvent.mouseDown(column("In Progress").getByText("牛乳"), {
    button: 0,
    clientX: 320,
    clientY: 60,
  });
  fireEvent.mouseMove(document, { clientX: 340, clientY: 60 });
  await screen.findByText(PICKED_UP);
  fireEvent.mouseMove(document, { clientX: 650, clientY: 60 });
  await screen.findByText("「買い物」は Done の1番目にあります。");
  fireEvent.mouseUp(document);
  rerender(<TaskBoard tasks={[{ ...task, status: "done" }]} />);

  expect(await column("Done").findByText("買い物")).toBeInTheDocument();
  expect(document.body).toHaveFocus();
});

const three = [
  buildTask({ id: "1", title: "買い物" }),
  buildTask({ id: "2", title: "掃除" }),
  buildTask({ id: "3", title: "洗濯" }),
];
const titles = (name: string) =>
  column(name)
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent);
/** Grabs the only card with a description at the given height. */
const dragWithMouse = async (from: number, x: number, y: number) => {
  fireEvent.mouseDown(screen.getByText("牛乳"), {
    button: 0,
    clientX: 20,
    clientY: from,
  });
  fireEvent.mouseMove(document, { clientX: 40, clientY: from });
  await screen.findByText(PICKED_UP);
  fireEvent.mouseMove(document, { clientX: x, clientY: y });
};

test.each([
  ["1回", 1, "3", ["掃除", "買い物", "洗濯"]],
  ["2回", 2, null, ["掃除", "洗濯", "買い物"]],
])(
  "先頭のカードで下矢印を%s押して離すと、その順に並べて保存し、フォーカスを残す",
  async (_, presses, beforeId, expected) => {
    const pending = Promise.withResolvers<TaskActionResult>();
    vi.mocked(moveTask).mockReturnValue(pending.promise);
    render(<TaskBoard tasks={three} />);

    await pickUp();
    for (let count = 1; count <= presses; count++) {
      await moveTo("{ArrowDown}", "Todo", count + 1);
    }
    await press("{Enter}");

    await waitFor(() => expect(titles("Todo")).toEqual(expected));
    expect(moveTask).toHaveBeenCalledExactlyOnceWith("1", "todo", beforeId);
    expect(handle()).toHaveFocus();
    pending.resolve({ ok: true });
  },
);

test("末尾のカードで上矢印を押して離すと、1つ上に移して保存する", async () => {
  render(<TaskBoard tasks={[three[1], three[2], three[0]]} />);

  await pickUp();
  await moveTo("{ArrowUp}", "Todo", 2);
  await press("{Enter}");

  await waitFor(() =>
    expect(moveTask).toHaveBeenCalledExactlyOnceWith("1", "todo", "3"),
  );
});

test("下へ動かしてから上へ戻して離すと、保存しない", async () => {
  render(<TaskBoard tasks={three} />);

  await pickUp();
  await moveTo("{ArrowDown}", "Todo", 2);
  await moveTo("{ArrowUp}", "Todo", 1);
  await press("{Enter}");

  expect(await screen.findByText(/元の位置に置きました/)).toBeInTheDocument();
  expect(moveTask).not.toHaveBeenCalled();
});

test("並べ替えの保存に失敗すると、元の順序に戻してエラーを表示する", async () => {
  vi.mocked(moveTask).mockResolvedValue({ ok: false, message: "失敗しました" });
  render(<TaskBoard tasks={three} />);

  await pickUp();
  await moveTo("{ArrowDown}", "Todo", 2);
  await press("{Enter}");

  expect(await screen.findByRole("alert")).toHaveTextContent("失敗しました");
  expect(titles("Todo")).toEqual(["買い物", "掃除", "洗濯"]);
  expect(handle()).toHaveFocus();
});

test.each([
  ["1枚目の上半分", 60, 1, "2"],
  ["1枚目の下半分", 120, 2, "3"],
  ["最後のカードより下", 400, 3, null],
])(
  "カードをマウスで別の列の%sに落とすと、その位置に保存する",
  async (_, y, rank, beforeId) => {
    render(
      <TaskBoard
        tasks={[
          { ...three[0], description: "牛乳" },
          { ...three[1], status: "done" },
          { ...three[2], status: "done" },
        ]}
      />,
    );

    await dragWithMouse(60, 650, y);
    await screen.findByText(`「買い物」は Done の${rank}番目にあります。`);
    fireEvent.mouseUp(document);

    await waitFor(() =>
      expect(moveTask).toHaveBeenCalledExactlyOnceWith("1", "done", beforeId),
    );
  },
);

test("カードをマウスですぐ下のカードの上半分に落としても、位置が変わらないので保存しない", async () => {
  render(<TaskBoard tasks={[{ ...three[0], description: "牛乳" }, three[1]]} />);

  await dragWithMouse(60, 40, 150);
  fireEvent.mouseUp(document);

  expect(await screen.findByText(/元の位置に置きました/)).toBeInTheDocument();
  expect(moveTask).not.toHaveBeenCalled();
});
