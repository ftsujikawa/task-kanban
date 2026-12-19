# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 概要
タスク管理カンバン。タスクの追加・編集・削除・一覧表示と
ステータス管理（Todo / In Progress / Done）ができる。
Next.js + Supabaseで構築し、Vercelにデプロイする。

## 技術スタック
- Next.js（App Router）
- TypeScript
- shadcn/ui（UI部品）
- Supabase（データベース）
- Vitest + Testing Library（テスト）
- Vercel（デプロイ）

## ディレクトリ構成

```
src/
├── app/               # ページ、レイアウト、Server Action(actions.ts)
├── components/        # 共通の画面部品(app-header.tsx)
│   ├── tasks/         # カンバンの画面部品
│   └── ui/            # shadcn/ui の部品(CLI で追加)
├── lib/
│   ├── supabase/      # クライアント、接続確認、DB の型定義
│   └── tasks/         # タスクの型と入力検証(task.ts)、並び順(order.ts)、DB 操作(repository.ts)
└── test/              # テスト共通の部品
supabase/migrations/   # 適用済みマイグレーションの SQL
```

## コマンド

パッケージマネージャーは npm(`package-lock.json` を管理)。

```bash
npm run dev            # 開発サーバー (http://localhost:3000)
npm run build          # 本番ビルド(型チェックを含む)
npm run lint           # ESLint
npm test               # 全テストを1回実行
npm run test:watch     # 監視モード
npm run test:coverage  # カバレッジ付き(src/ 全体が対象)

npx vitest run src/app/page.test.tsx       # 単一ファイル
npx vitest run -t "削除を確定すると"         # テスト名で絞り込み

npx shadcn@latest add <部品名> --dry-run   # 追加・変更されるファイルを事前に確認
npx shadcn@latest add <部品名>             # shadcn/ui の部品を追加
```

## 現状

タスクの一覧・追加・編集・削除と、編集フォームまたはドラッグ&ドロップでのステータス変更、ドラッグ&ドロップでの並べ替えまで実装済み。ログインはなく、全員が同じタスクを共有する(URL や公開キーを知る人は誰でも読み書きできる)。他の人の変更のリアルタイム反映は未実装。

## アーキテクチャ

Next.js 16(App Router)+ React 19 + TypeScript(strict)+ Tailwind CSS 4。`@/*` は `src/*` を指す。

### レンダリングとキャッシュ

`next.config.ts` で `cacheComponents` と `partialPrefetching` を有効にしているため、従来の App Router とは前提が異なる。

- データ取得はデフォルトで動的。キャッシュは `use cache` ディレクティブと `cacheLife` / `cacheTag` で明示する。
- キャッシュしないデータの取得や `cookies()` / `headers()` などの実行時 API は `<Suspense>` の内側に置く。外側に置くと静的シェルの事前レンダリングが妨げられる。
- ルートセグメント設定の `runtime` は使えない(Node.js ランタイム必須)。
- クライアント遷移では前のルートがアンマウントされず、`<Activity>` で非表示のまま state が保持される。ダイアログやフォームの state が遷移後も残る点に注意。
- リンクのプリフェッチはルートごとに共有される App Shell のみ。`params` / `searchParams` に依存する内容は遷移後に解決される。

詳細は `node_modules/next/dist/docs/app/getting-started/caching.md` と `node_modules/next/dist/docs/app/guides/preserving-ui-state.md` を参照。

### タスクのデータの流れ

- 表示: `page.tsx` → `<Suspense>` → `task-list.tsx`(サーバーで取得)→ `TaskBoard`(クライアント)。一覧はキャッシュせず、クライアントの state にも複製しない。
- 変更: ダイアログ → `actions.ts` → `repository.ts` → `refresh()`。`refresh()` が同じ往復で最新の一覧を返すので、再読み込みなしで反映される。
- 編集は、フォームを開いた時点から変わった項目だけを `findChanges()` で選んで送る。他の人が変えた別の項目を上書きしないため。変更がなければ通信せずに閉じる。
- 入力検証は `task.ts` の `parseTaskInput()` をクライアントとサーバーの両方で使い、編集の Server Action だけは一部の項目を受け取る `parseTaskChanges()` を使う。文字数の上限は DB の check 制約と揃える。
- Server Action は外部から直接呼べるため、引数は `unknown` として検証する。DB エラーの詳細は画面に返さず、サーバーのログに残す。
- Server Action は例外を投げず、`TaskActionResult`(`{ ok: true }` か `{ ok: false, message, fieldErrors? }`)を返す。対象がすでに削除されていた場合、編集は失敗として一覧を更新し、削除は成功として扱う。
- `task-list.tsx` の `await connection()` は消さない。ビルド時の事前レンダリングをここで止め、中断が取得エラーとして扱われるのを防いでいる。

### tasks テーブル

定義は `supabase/migrations/` を参照。

- `status` は enum `task_status`。画面の列の順序は enum の定義順(`TASK_STATUSES`)に従い、表示名は `TASK_STATUS_LABELS` で決まる。
- 並び順は `position` の昇順。値は全列を通して重複せず、新しいタスクは連番で末尾に入る。更新日時の列はない。
- 並べ替えは DB の関数 `move_task()` で行い、`position` を直接更新しない。前後の値の中間を取るため型は `numeric` で、同時の移動で値が重ならないように1件ずつ処理する。JavaScript では桁が落ちるので、`position` を計算や比較に使わない。
- 編集フォームでステータスを変えたときは `position` を変えないので、移動先の列の途中に入ることがある。
- 権限は `anon` の select / insert / update / delete だけ。`authenticated` には何も許可していないため、ログイン機能を追加するときは `grant` とポリシーの追加が必要。
- 項目を追加するときは、マイグレーション → 型の更新 → `task.ts` の `taskInputSchema` → `task-fields.tsx` と `task-card.tsx` → `src/test/supabase.ts` の `buildTask()` の順に揃える。

### ダイアログ

- 新しいダイアログは shadcn/ui の `Dialog`(削除などの確認は `AlertDialog`)と `use-task-dialog.ts` の `useTaskDialog()` を組み合わせて作る。マウントすると開き、閉じるアニメーションが終わると `onClosed` を呼ぶので、親はそこで条件付きレンダリングを外す。
- 送信ボタンとキャンセルボタンは `isPending` ではなく `isLocked` で無効にする。閉じるアニメーション中の二重送信も防ぐため。
- 入力フォームの `disablePointerDismissal` は消さない。外側を押したときに入力内容が失われるのを防いでいる。
- 閉じた後のフォーカス先は `task-dialogs.tsx` の `findFocusTarget()` が決める。カードが別の列に移ったり削除されたりすると、開いたボタンがなくなるため。
- `useTaskAction()` は `await` の後の state 更新を `startTransition` で包み直している。ダイアログを閉じるのと一覧の更新を同時に表示するため。

### ドラッグ&ドロップ

- `@dnd-kit/core` を使う。全体の設定は `task-drag-area.tsx`、位置の判定・キー操作・読み上げ文は `drag-options.ts`、保存と表示は `use-task-move.ts` にある。
- 保存は `moveTask()` でステータスと位置だけを更新する。他の人が直したタイトルや説明を上書きしないため。
- 移動先は「どのカードの前か」(`TaskPlace`)で表し、末尾は `beforeId: null`。画面の先行表示は `order.ts` の `placeTask()`、保存は `move_task()` が並べるので、規則を変えるときは両方を揃える。
- 移動中は差し込み位置を線で示すだけで、ほかのカードは動かさない。
- 離した直後の表示は `useOptimistic` で先に変え、失敗したら元の位置に戻して `FailureAlert` を出す。
- マウスはカード全体を 8px 動かすと、タッチは長押し(250ms)で始まる。短いタッチはスクロールになる。キーボードは移動ボタンだけが反応し、上下の矢印キーで順番、左右で列を選ぶ。
- `DndContext` の `id` は消さない。サーバーとブラウザで ID がずれて、ハイドレーションのエラーになる。
- カードは移動すると DOM 上でも動いてフォーカスを失うため、キーボードで動かした後のフォーカスは `useFocusOnMovedCard()` が移動先で戻す。

### Supabase

- 環境変数は `NEXT_PUBLIC_SUPABASE_URL`(プロジェクト URL)と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`(`sb_publishable_...` 形式の公開キー)。キーを増やすときは `.env.example` にも追記する。実際の値は `.env.local` にあり、Claude Code からの読み取りは `.claude/settings.json` で禁止している。
- `NEXT_PUBLIC_` の値はビルド時に埋め込まれ、ブラウザにも公開される。値を変えたら再ビルドが必要。秘密キー(`sb_secret_...`)にはこの接頭辞を付けない。
- 公開キーは誰でも使える前提なので、テーブルを作るときは必ず RLS を有効にし、ポリシーを設定する。
- クライアントは `src/lib/supabase/client.ts` の `createSupabaseClient()` で作る。セッションを保存しない設定なので、ログイン機能を追加するときは見直しが必要。
- サーバー起動時に `src/instrumentation.ts` が接続を確認し、失敗時だけ `[Supabase] 接続失敗: <理由>` を出力する。何も出なければ正常。失敗してもサーバーは起動する。
- 接続確認(`src/lib/supabase/connection.ts`)は、存在しないテーブル `_connection_check` への問い合わせに `PGRST205` が返れば成功とみなす。このテーブルは作成しない。
- マイグレーションの適用や SQL の実行には Supabase MCP(`.mcp.json`)を使う。リモートのプロジェクト `task-kanban` を直接操作する点に注意。ローカル環境は未導入。
- スキーマを変えたら、同じ SQL を `supabase/migrations/<version>_<名前>.sql` に残し、MCP の `generate_typescript_types` で `src/lib/supabase/database.types.ts` を更新する(`<version>` は MCP の `list_migrations` で確認)。適用済みの SQL ファイルは書き換えず、変更は新しいマイグレーションで行う。
- 新しいテーブルには `anon` の読み書き権限が付かない。RLS のポリシーに加えて `grant` も必要。

### スタイル

- Tailwind は PostCSS ではなく、`next.config.ts` の `turbopack.rules` に登録した `@tailwindcss/turbopack` ローダーで処理する。`postcss.config` も `tailwind.config` も存在しない。
- テーマは `src/app/globals.css` の `@theme inline` で CSS 変数から定義する。色は `bg-primary` や `text-muted-foreground` などの変数名のクラスで指定できる。
- ダークモードは `prefers-color-scheme` に従う。`.dark` クラスも切り替え機能もないため、shadcn/ui のドキュメントにある `.dark { ... }` や `next-themes` の手順はそのまま使えない。ダーク用の色は `globals.css` の `@media (prefers-color-scheme: dark)` 内に書く。

### shadcn/ui

- 設定は `components.json`。スタイルは `base-nova` で、土台は Radix UI ではなく Base UI(`@base-ui/react`)。別の要素として描画するときは `asChild` ではなく `render` を使う。ネット上の例は Radix UI 版が多い点に注意。
- 画面の部品は `@/components/ui/` の shadcn/ui を使い、カンバン固有の組み立てだけを `components/tasks/` に置く。`components/ui/` のファイルは CLI の出力のまま変更せず、見た目の調整は使う側の `className` で行う。
- 部品を追加したら `globals.css` の差分を確認する。`init` をやり直すと、`.dark` 方式と自己参照の `--font-sans: var(--font-sans)` が生成される(どちらも手で直した箇所)。
- クラス名の結合には `@/lib/utils` の `cn()` を使う。実体は shadcn 公式の `cn` パッケージで、`clsx` と `tailwind-merge` は不要。
- `shadcn` パッケージは `globals.css` が `shadcn/tailwind.css` を読み込むために必要なので、依存関係から外さない。

### デザインルール

画面を追加・変更するときは、次のルールで既存の画面と揃える。

**色**
- 色は `bg-muted` や `text-muted-foreground` などのテーマ変数のクラスで指定する。`bg-white` や `text-zinc-600`、カラーコードは直接書かない。
- アクセント色はインディゴ(`globals.css` の `--primary` と `--ring`)。主要な操作、ロゴ、フォーカス表示だけに使う。色を変えるときはライト用とダーク用の両方を直す。
- 例外はステータスの色だけで、`task-column.tsx` の `STATUS_ICONS` にまとめる(Todo はグレー、In Progress は amber、Done は emerald。ライトは 600、ダークは 400)。色だけで区別せず、アイコンと文字を必ず添える。
- 赤(`destructive`)は削除とエラーだけに使う。

**部品の使い分け**
- 主要な操作は `Button` の `default`(1つの画面やダイアログに1つ)、キャンセルは `outline`、削除の確定は `destructive`、カード内の操作は `ghost`。大きさは通常 `lg`、カード内のアイコンボタンは `icon-sm`。
- 件数は `Badge`、空の状態は `Empty`、操作や取得の失敗は `FailureAlert`、入力欄ごとのエラーは `FieldError` で表示する。
- 選択欄は `NativeSelect` を使う。スマホで OS 標準の選択画面が開き、`FormData` でそのまま値を取れるため。
- 読み込み中は `Skeleton` で実際の画面と同じ配置を再現する。`TaskBoard` の配置を変えたら `task-board-skeleton.tsx` も揃える。
- アイコンは `lucide-react` に統一する。

**レイアウト**
- ヘッダーと本文の幅は `max-w-6xl`、左右の余白は `px-4 sm:px-8` で揃える。
- スマホ幅を基準に書き、`md` 以上で3列にする。幅 375px で横にはみ出さないようにする。
- 列は `rounded-2xl` の薄い背景のパネル、その上に `Card` を置く。影はカードだけに付け、控えめにする。
- ユーザーが入力した文字を表示する要素には `wrap-anywhere` を付ける。区切りのない長い文字列でのはみ出しを防ぐため。

**アクセシビリティ**
- アイコンだけのボタンには、対象がわかる `aria-label` を付ける(例: `「買い物」を編集`)。装飾のアイコンには `aria-hidden` を付ける。
- 操作ボタンはホバー時だけの表示にしない。タッチ操作で使えなくなるため。
- フォーカス表示(`focus-visible:ring-*`)は消さない。

**確認**
- 見た目を変えたら、Playwright MCP でライトとダーク、PC 幅(1280px)とスマホ幅(375px)を確認する。
- `globals.css` の変更が開発サーバーに反映されないことがある。そのときは開発サーバーを再起動するか、本番ビルドで確認する。

### テスト

- Vitest + React Testing Library(jsdom)。テストは対象の隣に `src/**/*.test.{ts,tsx}` として置く。それ以外の場所は実行対象外。
- Vitest の globals は無効なので、`test` / `expect` などは `vitest` から import する。DOM の後片付けと jest-dom マッチャーの登録は `vitest.setup.ts` が行う。
- `async` な Server Component は `render()` に直接渡せない。`render(await TaskList())` とするか、`react-dom/static` の `prerender` を使う(`page.test.tsx`)。E2E テストの環境は未導入。
- Supabase は `src/test/supabase.ts` の `stubSupabaseFetch()` で `fetch` だけを差し替え、クライアント自体は本物を使う。
- 追加・編集のダイアログの role は `dialog`、削除確認は `alertdialog`。アニメーションや実際の見た目は jsdom で再現されないので、ブラウザで確認する。
- 画面のテストでは Server Action(`@/app/actions`)をモックする。`next/cache` と `next/server` は Next.js のサーバー外では動かないため、これらを使うコードのテストでもモックする。
- 開発サーバーもリモートの DB につながる。動作確認で作ったタスクは、確認後に自分が作った分だけ削除する。

## コーディングルール

- 変更後は必ず `npm test` でテストが通ることを確認してください
- 変更は1つの関心事に絞り、小さい単位で行ってください
- 指示された範囲以外のコードを変更しないでください

## コーディング規約
- コンポーネントは関数コンポーネントで記述してください
- 変数名・関数名はキャメルケースで書いてください
- コミットメッセージは日本語で書いてください

## テストルール
- 網羅性: 正常系・異常系・境界値を検討してください
- 可読性: テスト名に条件と期待する結果を明示してください
- 保守性: 実装の内部構造ではなくユーザーから見た振る舞いをテストしてください
- 独立性: テスト間で状態を共有しないでください
- 状態遷移: 画面遷移の順方向・逆方向を検証してください
- モック方針: 外部依存のみモック化してください

## 禁止事項
- console.logを本番コードに残さないでください
- 既存のテストを削除しないでください
- any型を使用しないでください

## MCP活用ルール
- Next.js・Supabase・Vitestなどの最新仕様はContext7 MCPを使って公式ドキュメントを確認してください
