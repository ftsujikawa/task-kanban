// @vitest-environment node
import { expect, test } from "vitest";
import { parseTaskInput } from "@/lib/tasks/task";

const validInput = { title: "牛乳を買う", description: "2本", status: "todo" };

test.each(["todo", "in_progress", "done"])(
  "ステータスが %s で他も正しければ、入力値を返す",
  (status) => {
    expect(parseTaskInput({ ...validInput, status })).toEqual({
      ok: true,
      input: { ...validInput, status },
    });
  },
);

test("前後に空白があれば、取り除いた値を返す", () => {
  expect(
    parseTaskInput({ ...validInput, title: "  牛乳 ", description: "\n2本 " }),
  ).toEqual({
    ok: true,
    input: { title: "牛乳", description: "2本", status: "todo" },
  });
});

test.each([
  ["1文字", "あ"],
  ["100文字", "あ".repeat(100)],
  ["絵文字100個", "😀".repeat(100)],
])("タイトルが%sなら、受け付ける", (_, title) => {
  expect(parseTaskInput({ ...validInput, title }).ok).toBe(true);
});

test.each([
  ["空文字", "", "入力してください"],
  ["空白のみ", " 　\n", "入力してください"],
  ["101文字", "あ".repeat(101), "100文字以内"],
  ["文字列以外", 123, "入力してください"],
])("タイトルが%sなら、タイトルのエラーを返す", (_, title, message) => {
  expect(parseTaskInput({ ...validInput, title })).toEqual({
    ok: false,
    fieldErrors: { title: expect.stringContaining(message) },
  });
});

test.each([
  ["空", ""],
  ["1000文字", "あ".repeat(1000)],
])("説明が%sなら、受け付ける", (_, description) => {
  expect(parseTaskInput({ ...validInput, description }).ok).toBe(true);
});

test("説明が1001文字なら、説明のエラーを返す", () => {
  expect(
    parseTaskInput({ ...validInput, description: "あ".repeat(1001) }),
  ).toEqual({
    ok: false,
    fieldErrors: { description: expect.stringContaining("1000文字以内") },
  });
});

test.each(["", "archived", null])(
  "ステータスが不正な値 %s なら、ステータスのエラーを返す",
  (status) => {
    expect(parseTaskInput({ ...validInput, status })).toEqual({
      ok: false,
      fieldErrors: { status: expect.any(String) },
    });
  },
);

test.each([null, undefined, "text"])(
  "入力が %s でオブジェクトでないなら、例外を投げずにエラーを返す",
  (value) => {
    expect(parseTaskInput(value).ok).toBe(false);
  },
);
