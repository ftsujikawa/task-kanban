# タスク管理カンバン

タスクを Todo / In Progress / Done の3列で管理する Web アプリです。カードをドラッグして、ステータスと並び順を変えられます。

**公開サイト**: https://task-kanban-taupe-nine.vercel.app

> [!WARNING]
> ログイン機能はありません。公開サイトのタスクは全員で共有していて、誰でも閲覧・編集・削除できます。個人情報や秘密の内容は書き込まないでください。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/board-dark.png">
  <img src="docs/images/board-light.png" alt="Todo、In Progress、Done の3列にタスクのカードが並ぶ画面">
</picture>

## 主な機能

- タスクの追加・編集・削除
- ドラッグ&ドロップでのステータス変更と並べ替え
- マウス、タッチ、キーボードのどれでも操作できる
- スマートフォンの画面幅とダークモードに対応(ダークモードは OS の設定に従う)

ほかの人の変更は自動では表示されません。最新の状態を見るには、ページを再読み込みしてください。

## 使い方

### タスクを追加・編集・削除する

「タスクを追加」ボタンで追加し、カードの鉛筆アイコンで編集、ゴミ箱アイコンで削除します。タイトルは必須で100文字まで、説明は任意で1000文字までです。

編集では変更した項目だけを保存するので、ほかの人が同時に直した別の項目は上書きしません。

<img src="docs/images/edit.png" alt="タイトル、説明、ステータスを入力する編集ダイアログ" width="720">

### カードを動かす

動かしている間は、カードが入る位置に線が表示されます。

<img src="docs/images/drag.png" alt="Todo のカードを In Progress の2枚のカードの間へドラッグしている画面" width="720">

| 操作方法 | 動かし方 |
| --- | --- |
| マウス | カードをドラッグする |
| タッチ | カードを長押ししてから動かす |
| キーボード | 移動ボタン(点が6つのアイコン)にフォーカスし、スペースキーでつかむ。上下の矢印キーで順番、左右で列を選び、スペースキーで置く。Esc キーで取り消す |

### スマートフォンで使う

画面の幅が狭いときは、列が縦に並びます。

<img src="docs/images/mobile.png" alt="スマートフォンの幅で列が縦に並ぶ画面" width="280">

## 技術スタック

| 用途 | 使用技術 |
| --- | --- |
| フレームワーク | Next.js 16(App Router)、React 19 |
| 言語 | TypeScript |
| 画面 | Tailwind CSS 4、shadcn/ui、dnd kit |
| データベース | Supabase(PostgreSQL) |
| 入力検証 | Zod |
| テスト | Vitest、Testing Library |
| デプロイ | Vercel |

## 開発環境の準備

Node.js(22.12 以上の 22 系、24 系、または 26 以上)と npm、Supabase のプロジェクトが必要です。

1. リポジトリを取得して、依存パッケージを入れます。

   ```bash
   git clone https://github.com/ftsujikawa/task-kanban.git
   cd task-kanban
   npm install
   ```

2. Supabase の SQL Editor で、`supabase/migrations/` の SQL をファイル名の順に実行します。テーブル、アクセス権限、並べ替え用の関数が作られます。

3. 環境変数のファイルを作り、値を書き込みます。

   ```bash
   cp .env.example .env.local
   ```

   | 変数名 | 値 |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase のプロジェクト URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 公開キー(`sb_publishable_` で始まるもの) |

   `NEXT_PUBLIC_` で始まる値はブラウザにも公開されます。秘密キー(`sb_secret_` で始まるもの)は設定しないでください。

4. 開発サーバーを起動し、http://localhost:3000 を開きます。

   ```bash
   npm run dev
   ```

   Supabase に接続できないときは、ターミナルに `[Supabase] 接続失敗` と理由が表示されます。

## コマンド

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバーを起動 |
| `npm run build` | 本番用にビルド(型チェックを含む) |
| `npm start` | ビルドしたアプリを起動 |
| `npm run lint` | ESLint でコードを検査 |
| `npm test` | 全テストを1回実行 |
| `npm run test:watch` | ファイルの変更を監視してテストを実行 |
| `npm run test:coverage` | カバレッジ付きでテストを実行 |

## ディレクトリ構成

```
src/
├── app/               # ページ、レイアウト、Server Action
├── components/
│   ├── tasks/         # カンバンの画面部品
│   └── ui/            # shadcn/ui の部品
├── lib/
│   ├── supabase/      # Supabase への接続と型定義
│   └── tasks/         # タスクの入力検証、並び順、DB 操作
└── test/              # テスト共通の部品
supabase/migrations/   # データベースの定義(SQL)
docs/images/           # この README の画像
```

設計の詳細とコーディングルールは [CLAUDE.md](CLAUDE.md) にあります。

## デプロイ

`main` ブランチにプッシュすると、Vercel が自動で本番サイトに反映します。別の環境にデプロイするときは、上の2つの環境変数を Vercel のプロジェクトにも設定してください。値はビルド時に埋め込まれるため、変えたら再デプロイが必要です。
