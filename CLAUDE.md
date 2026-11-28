# LogLens — 作業メモ（Claude Code 向け）

ブラウザだけで動く汎用ログビューア。要件は [REQUIREMENTS.md](REQUIREMENTS.md)、UI/UX とビジュアルの規則は [DESIGN.md](DESIGN.md)。迷ったらこの2つに従う。

## 現在の状態（2026-11-28）

- 要件定義と DESIGN.md が完成。コードはまだない（`scripts/` の検証スクリプトだけ）
- git は `main` で初期化済み。GitHub の `das0427/loglens`（公開、MIT）はまだ作っていない。作成と push はユーザーの承認を得てから行う
- git の `user.name` / `user.email` は未設定。コミットするときは、このリポジトリだけに GitHub の noreply アドレス（`<id>+das0427@users.noreply.github.com`、id は `gh api user --jq .id` で取得する）を設定する。ユーザーの実際のメールアドレスは使わない
- 次の作業: REQUIREMENTS.md「8. 実装の順序」の **M0 技術検証**（単一 HTML を `file://` で開き、Blob URL の Worker、File System Access API、DecompressionStream、ハッシュ方式の CSP が動くことを確かめる。あわせて、Worker の中から外部ホストへの `fetch()` が CSP で止まることを、`file://` と `hosted` ビルドの両方で確かめる）

## 作業の進め方

- モデルの使い分け: オーケストレーターは Opus（xhigh）、実装は Sonnet のサブエージェント、設計や難しい判断は Opus。技術的に難しい箇所（M0 の技術検証、仮想スクロール、Worker の索引など）では、一部の作業を Fable（`model: "fable"`, `effort: "low"`）のサブエージェントに任せてよい。`fork` はモデルの指定を無視するので、モデルを指定するときは `general-purpose` などを使い、`model` を明示する
- 依存の追加: `node scripts/check-deps.mjs <pkg>` で「直近1年以内のリリース・寛容なライセンス・メンテナンスの継続」を確認し、REQUIREMENTS.md 6.2 の「採用」の表に追記してからインストールする。実行時の依存は preact / @preact/signals / lucide-preact だけに保つ
- 色: 色の値は `scripts/palette.mjs` だけで定義する。HEX を直接書かない。トークンを変えたら `node scripts/palette.mjs` で検証し、`--css` の出力を `src/styles/tokens.css` に反映する
- 外部通信と禁止事項: 外部 CDN・Web フォント・解析ツールを使わない。`innerHTML`、ページ遷移による送信、グラデーション、`backdrop-filter` は禁止（DESIGN.md 2章・10章）。Worker は両ビルドとも Blob URL から起動する（URL から読み込んだ Worker はページの `<meta>` の CSP を引き継がないため。REQUIREMENTS.md N-SEC-2）
- 日本語の文章（文書、UI 文言、コミットメッセージ、PR）は、`~/.claude/skills/` にある yomiyasu（v3.4.1）・natural-japanese（v2.0.0）・nihongo（v3.1.1）の規則で点検する。yomiyasu の SKILL.md は同梱の Python スクリプトを `allowed-tools` で事前許可しているが、ユーザーの承認なしに実行しない
- 対応ブラウザは Chromium 系だけ。E2E テストも Chromium だけで実行する

## スクリプト

| コマンド | 内容 |
|---|---|
| `node scripts/palette.mjs` | カラートークンのコントラスト検証（基準を満たさなければ exit 1） |
| `node scripts/palette.mjs --css` | トークンの CSS を出力 |
| `node scripts/check-deps.mjs <pkg...>` | 依存が選定基準を満たすかを確認（最新リリース日・ライセンス（SPDX の式で評価）・スター・アーカイブ）。満たさないものがあれば exit 1 |
