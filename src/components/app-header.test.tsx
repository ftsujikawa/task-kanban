import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import { AppHeader } from "@/components/app-header";

test("ヘッダーを表示すると、アプリ名をページの見出しとして示す", () => {
  render(<AppHeader />);

  expect(
    within(screen.getByRole("banner")).getByRole("heading", {
      level: 1,
      name: "タスク管理カンバン",
    }),
  ).toBeInTheDocument();
});
