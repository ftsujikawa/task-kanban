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
- Supabase（データベース）
- Vitest + Testing Library（テスト）
- Vercel（デプロイ）

## ディレクトリ構成
src/
└── app/　　　　　　# ページとレイアウト
　　├── page.tsx　　# トップページ
　　├── layout.tsx　# 共通レイアウト
　　└── globals.css # グローバルスタイル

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
npx vitest run -t "renders the main heading"  # テスト名で絞り込み
```

## 現状

カンバンアプリの予定だが、`src/app/` はまだ `create-next-app` の初期画面のまま。タスクのデータモデル、永続化、状態管理は未決定。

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

### スタイル

- Tailwind は PostCSS ではなく、`next.config.ts` の `turbopack.rules` に登録した `@tailwindcss/turbopack` ローダーで処理する。`postcss.config` も `tailwind.config` も存在しない。
- テーマは `src/app/globals.css` の `@theme inline` で CSS 変数から定義する。ダークモードは `prefers-color-scheme` に従う。

### テスト

- Vitest + React Testing Library(jsdom)。テストは対象の隣に `src/**/*.test.{ts,tsx}` として置く。それ以外の場所は実行対象外。
- Vitest の globals は無効なので、`test` / `expect` などは `vitest` から import する。DOM の後片付けと jest-dom マッチャーの登録は `vitest.setup.ts` が行う。
- `async` な Server Component は Vitest では描画できない。E2E テストの環境は未導入。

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

