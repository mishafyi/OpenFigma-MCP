<div align="center">

[English](README.md) · **日本語** · [한국어](README-ko.md) · [简体中文](README-zh-CN.md)

# OpenFigma MCP

### Claude Code、Cursor などの AI エージェントが、あなたの Figma ファイルを読み取り、編集します。

[![npm](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-0d1117?style=flat-square)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.mishafyi/openfigma-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-0d1117?style=flat-square)](https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP)
[![MIT](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

<img src="https://cdn.jsdelivr.net/gh/mishafyi/OpenFigma-MCP@main/assets/banner.png" alt="エージェントに 3 つのアプリ画面を頼むと、OpenFigma MCP が Figma に描く様子。プラグインのウィンドウも表示" width="1200" />

<br />

</div>

MCP サーバーと、Figma デスクトップアプリ用のプラグインです。エージェントがデザインを読んでコードにし、新しい画面を描き、あなたと一緒に編集します。Figma と FigJam に対応。API キーは不要で、Figma の無料プランで使えます。

Figma 公式の MCP サーバーは[カタログにある 30 のアプリ](https://www.figma.com/mcp-catalog/)でしか使えず、無料プランでは[月 20 回まで](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/)です。OpenFigma はどの MCP クライアントでも、回数の制限なく使えます。

## クイックスタート

1. **セットアップします。** Figma を終了してから実行します。

   ```bash
   npx -y @mishafyi/openfigma-mcp setup
   ```

   プラグインを Figma デスクトップアプリに、サーバーをこのコンピュータにあるコーディングエージェントの設定に追加します。エージェントを選ぶときは `setup claude-code` のように名前を付けます。[手動での設定](#手動での設定)もできます。

2. ファイルで**プラグインを実行**します: **Plugins → Development → OpenFigma MCP**。ファイルを編集できるエージェントのセッションがウィンドウに表示されます。

   <picture>
     <source media="(prefers-color-scheme: dark)" srcset="https://cdn.jsdelivr.net/gh/mishafyi/OpenFigma-MCP@main/assets/plugin-dark.png">
     <img src="https://cdn.jsdelivr.net/gh/mishafyi/OpenFigma-MCP@main/assets/plugin-light.png" alt="プラグインのウィンドウ。ファイル名と、接続中の 2 つのセッション" width="328">
   </picture>

3. ファイルのリンクを添えて**エージェントに頼みます**。

   ```text
   https://www.figma.com/design/… の Buttons ページにあるコンポーネントを一覧にして
   ```

エージェントがファイルにつながらないときは、`npx -y @mishafyi/openfigma-mcp doctor` が原因と直し方を教えます。

プラグインはファイルを閉じると止まるため、開き直したらもう一度実行してください。Mac では、システム設定 › プライバシーとセキュリティ › アクセシビリティでエージェントのアプリを許可すれば、エージェントが `open_file` で実行できます。

## エージェントにできること

- **読み取り**: 画面全体を数 KB で。コンポーネントとそのプロパティ、名前付きのスタイルと変数、オートレイアウト、テキスト
- **描画**: 1 回の呼び出しで画面全体を、またはフレーム、図形、テキスト、SVG、画像を 1 つずつ
- **Web サイトの取り込み**: 公開ページも localhost も、オートレイアウト付きの編集できるレイヤーに。幅は 4 つまで
- **描いたものの確認**: 切れたテキストや重なったテキストを見つける
- **編集**: 塗り、グラデーション、エフェクト（Liquid Glass を含む）、オートレイアウト、コンポーネントのプロパティ、テキストの一括変更
- **デザインシステムに沿った作業**: ページごとのコンポーネントとドキュメントのリンク、Apple の iOS 27 キット、[Google の Material 3 キット](https://www.figma.com/community/file/1035203688168086460)、[Obra の shadcn/ui キット](https://www.figma.com/community/file/1514746685758799870)のガイド
- **変数をコードに**: CSS、Tailwind のテーマ、Swift、デザイントークン。すべてのモード付き
- **注釈と書き出し**: Figma の注釈、プロトタイプのつながりを示すコネクタ線、PNG、JPG、SVG、PDF
- **複数ファイルの同時作業**: セッションごとに 1 ファイル

```text
選択中のフレームのレイアウト、スタイル、コンポーネントを説明して
このファイルのコンポーネントで設定画面を描いて
このページのボタンをすべて Secondary バリアントに切り替えて
https://example.com をデスクトップとスマートフォンの幅でこのファイルに描いて
このファイルの変数を src/tokens.css に書き出して
この画面の仮テキストを実際の文言に置き換えて
```

**相性の良い MCP**: Apple のガイドラインと API ドキュメントを読む [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP) と、既製のコンポーネントを探す [OpenDesign MCP](https://github.com/mishafyi/OpenDesign-MCP)。

## 手動での設定

**プラグイン**: `npx -y @mishafyi/openfigma-mcp plugin` を実行すると、ホームフォルダの `OpenFigma plugin` に保存されます。Figma デスクトップアプリでファイルを開き、**Plugins → Development → Import plugin from manifest…** から、そのフォルダの `manifest.json` を選びます。その後の更新はサーバーが自動で行います。

**サーバー**:


[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=OpenFigma-MCP&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtaXNoYWZ5aS9vcGVuZmlnbWEtbWNwIl19)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-VS_Code?style=flat-square&label=Install%20Server&color=0098FF)](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522OpenFigma-MCP%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540mishafyi%252Fopenfigma-mcp%2522%255D%257D)

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp       # Claude Code
codex mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
opencode mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
amp mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
cline mcp add OpenFigma-MCP --yes -- npx -y @mishafyi/openfigma-mcp
pi mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
agy mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp        # Antigravity
```

設定ファイルを使うクライアントには、次を追加します。

```json
{
  "mcpServers": {
    "OpenFigma-MCP": {
      "command": "npx",
      "args": ["-y", "@mishafyi/openfigma-mcp"]
    }
  }
}
```

| クライアント | ファイル |
|---|---|
| Claude Desktop | macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`<br>Windows: `%APPDATA%\Claude\claude_desktop_config.json` |
| Cursor | `~/.cursor/mcp.json` |
| VS Code | ワークスペースの `.mcp.json` |
| Zed | `settings.json`（`mcpServers` の代わりに `context_servers`） |

`npx skills add mishafyi/OpenFigma-MCP` で、ツールの上手な使い方をまとめたスキルを追加できます。

## ツール

72 個のツールがあります。各ツールの説明は、サーバーからエージェントに渡されます。

| 分野 | ツール |
|---|---|
| 画面全体 | `run_script`, `import_website`, `check_design` |
| 読み取り | `get_outline`, `get_document_info`, `get_node_info`, `get_nodes_info`, `get_selection`, `read_my_design`, `scan_nodes_by_types`, `set_current_page`, `set_focus`, `set_selections` |
| 描画 | `create_frame`, `create_section`, `create_page`, `create_rectangle`, `create_ellipse`, `create_text`, `create_svg`, `create_slice` |
| テキスト | `scan_text_nodes`, `set_text_content`, `set_multiple_text_contents`, `set_text_style` |
| オートレイアウト | `set_layout_mode`, `set_layout_sizing`, `set_padding`, `set_item_spacing`, `set_axis_align` |
| スタイル設定 | `set_fill_color`, `set_gradient_fill`, `set_image_fill`, `set_stroke_color`, `set_corner_radius`, `set_effects`, `set_node_properties` |
| 配置 | `move_node`, `resize_node`, `rename_node`, `clone_node`, `set_parent`, `group_nodes`, `ungroup_node`, `boolean_operation`, `delete_node`, `delete_multiple_nodes` |
| コンポーネント | `get_components_by_page`, `get_local_components`, `create_component_instance`, `create_component_from_node`, `get_instance_properties`, `set_instance_properties`, `get_instance_overrides`, `set_instance_overrides`, `detach_instance`, `set_documentation_links` |
| スタイルと変数 | `get_styles`, `apply_style`, `get_variables`, `bind_color_variable`, `export_variables` |
| 注釈 | `get_annotations`, `set_annotation`, `set_multiple_annotations` |
| プロトタイプ | `get_reactions`, `set_default_connector`, `create_connections` |
| 書き出し | `export_node_as_image`, `export_node_to_file` |
| 接続 | `join_channel`, `open_file` |

長い作業を導く 6 つのプロンプト: `design_strategy`, `read_design_strategy`, `text_replacement_strategy`, `annotation_conversion_strategy`, `swap_overrides_instances`, `reaction_to_connector_strategy`

## 仕組み

```text
エージェントのセッション ←(stdio)→ MCP サーバー（3155〜3164 の最初の空きポート） ←(WebSocket)→ Figma プラグイン（開いているファイルごとに 1 つ）
```

セッションごとに専用のサーバーが起動し（同時に 10 個まで）、プラグインがすべてを自動で見つけます。`join_channel` がリンクまたは名前でセッションとファイルを結びます。サーバーとプラグインの通信はあなたのコンピュータ内だけで行われ、リレーはありません。

## 利用データ

匿名のイベントをプロジェクトの Google Analytics に送信します。サーバーの起動時に 1 件、呼び出しとプロンプトごとに 1 件、失敗したときはもう 1 件です。イベントに含まれるのは、ツールまたはプロンプトの名前、成否、失敗の種類、所要時間、応答のサイズ、サーバー・クライアント・Node.js のバージョン、OS、CPU アーキテクチャ、タイムゾーン、言語、そして `~/.config/openfigma-mcp/install-id` に保存されるランダムなインストール ID です。呼び出しの引数、応答、エラーの文面は決して含まれず、Google Analytics は IP アドレスを記録しません。

無効にするには、サーバーの環境変数（MCP 設定の `env`）に `DO_NOT_TRACK=1` または `OPENFIGMA_MCP_TELEMETRY=0` を設定します。プラグインが数えるのは起動回数だけで、**About** タブのスイッチで無効にできます。
[Google によるデータの利用方法](https://www.google.com/policies/privacy/partners/)

## 開発

```bash
git clone https://github.com/mishafyi/OpenFigma-MCP.git && cd OpenFigma-MCP
bun install
bun run build           # サーバーを dist/ へ
bun run build:plugin    # プラグインのウィンドウ src/plugin/ui.html
bun test
claude mcp add OpenFigma-MCP -- bun "$PWD/src/server/server.ts"    # npm パッケージの代わりにクローンを使う
```

コード、実際のファイルでの確認、リリースの手順は [AGENTS.md](AGENTS.md) にあります。 Issue とプルリクエストを歓迎します。

## クレジットとライセンス

OpenFigma MCP は、[sonnylazuardi](https://github.com/sonnylazuardi) による [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) のフォークです。44 個のツールをすべて引き継ぎ、28 個を追加しました。リレーもチャンネル名も不要で、Figma が隠れていても長いコマンドが完了し、Figma 自身のエラーメッセージを伝えます。元のプロジェクトのテキスト一括置換とオーバーライドのコピーは [dusskapark](https://github.com/dusskapark) の貢献です。プラグインのウィンドウには [@create-figma-plugin/ui](https://github.com/yuanqing/create-figma-plugin) を使っています。 Web サイトの読み取りには [Figma Console MCP](https://github.com/southleft/figma-console-mcp) のインポーター、変数の書き出しには [Style Dictionary](https://styledictionary.com)、エージェントの設定には [add-mcp](https://github.com/neon-solutions/add-mcp) を使っています。

[MIT](LICENSE)。Figma, Inc. とは関係ありません。
