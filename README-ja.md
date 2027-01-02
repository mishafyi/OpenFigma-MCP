<div align="center">

[English](README.md) · **日本語** · [한국어](README-ko.md) · [简体中文](README-zh-CN.md)

# OpenFigma MCP

### Claude Code、Cursor などの AI エージェントが、月の回数制限なしに Figma ファイルを読み取り、編集します。

[![npm](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MIT](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

<img src="https://raw.githubusercontent.com/mishafyi/OpenFigma-MCP/main/assets/banner.png" alt="エージェントに 3 つのアプリ画面を頼むと、OpenFigma MCP が Figma に描く様子。プラグインのウィンドウも表示" width="1200" />

</div>

Figma デスクトップアプリ用のプラグインと、エージェント用のサーバーです。API キーは不要で、Figma の無料プランで使えます。Figma 公式のサーバーは[カタログにある 30 のアプリ](https://www.figma.com/mcp-catalog/)でしか使えず、無料プランでは[月 20 回まで](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/)です。

## クイックスタート

<img src="https://raw.githubusercontent.com/mishafyi/OpenFigma-MCP/main/assets/setup.gif" alt="セットアップの流れ（20 秒の動画）: コマンドを 1 つ実行し、Figma のメニューからプラグインを起動し、エージェントがアプリの 3 画面を描き、次回はボタン 1 つでプラグインを起動する様子" width="800" />

1. **セットアップします。** Figma を終了してから実行します。

   ```bash
   npx -y @mishafyi/openfigma-mcp setup
   ```

   プラグインを Figma に、サーバーをコーディングエージェントに追加します。

2. ファイルで**プラグインを起動**します: Figma のロゴから **Plugins → Development → OpenFigma MCP**。次にファイルを開いたときは、何も選択していない状態で右側の **Start OpenFigma MCP** を押します。

3. ファイルのリンクを添えて**エージェントに頼みます**。

   ```text
   https://www.figma.com/design/… のコンポーネントで設定画面を描いて
   このページのボタンをすべて Secondary バリアントに切り替えて
   https://example.com をデスクトップとスマートフォンの幅でこのファイルに描いて
   このファイルの変数を src/tokens.css に書き出して
   ```

うまくつながらないときは、`npx -y @mishafyi/openfigma-mcp doctor` が原因と直し方を教えます。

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

<details>
<summary><b>72 個すべてのツール</b></summary>

各ツールの説明は、サーバーからエージェントに渡されます。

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

</details>

<details>
<summary><b>手動での設定</b></summary>

`npx -y @mishafyi/openfigma-mcp setup claude-code` のように名前を付けると、そのエージェントだけを設定します。

**プラグイン**: Figma を終了してから `npx -y @mishafyi/openfigma-mcp plugin` を実行すると、Figma に追加されます。その後の更新はサーバーが自動で行います。Figma が開いている間は、ホームフォルダの `OpenFigma plugin` に保存されるだけです。その場合は Figma デスクトップアプリでファイルを開き、**Plugins → Development → Import plugin from manifest…** から、そのフォルダの `manifest.json` を選びます。

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=OpenFigma-MCP&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtaXNoYWZ5aS9vcGVuZmlnbWEtbWNwIl19)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-VS_Code?style=flat-square&label=Install%20Server&color=0098FF)](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522OpenFigma-MCP%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540mishafyi%252Fopenfigma-mcp%2522%255D%257D)

Claude Code では `claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp` を実行します。設定ファイルを使うクライアントには、次を追加します。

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

`npx skills add mishafyi/OpenFigma-MCP` で、ツールの上手な使い方をまとめたスキルを追加できます。

</details>

<details>
<summary><b>仕組み</b></summary>

```text
エージェントのセッション ←(stdio)→ MCP サーバー（3155〜3164 の最初の空きポート） ←(WebSocket)→ Figma プラグイン（開いているファイルごとに 1 つ）
```

セッションごとに専用のサーバーが起動し、初めて Figma を使うときにポートを 1 つ取ります。そのため、セッションはいくつでも開いておけ、同時に Figma を使えるのは 10 個までです。プラグインはそれらを自動で見つけます。`join_channel` がリンクまたは名前でセッションとファイルを結びます。サーバーとプラグインの通信はあなたのコンピュータ内だけで行われ、リレーはありません。

プラグインはファイルを閉じると止まります。Mac では、システム設定 › プライバシーとセキュリティ › アクセシビリティ（macOS 27.3 からは「システムとアプリの保護の上書き」）でエージェントのアプリを許可すれば、エージェントが `open_file` で起動し直せます。

</details>

<details>
<summary><b>開発</b></summary>

```bash
git clone https://github.com/mishafyi/OpenFigma-MCP.git && cd OpenFigma-MCP
bun install
bun run build           # サーバーを dist/ へ
bun run build:plugin    # プラグインのウィンドウ src/plugin/ui.html
bun test
claude mcp add OpenFigma-MCP -- bun "$PWD/src/server/server.ts"    # npm パッケージの代わりにクローンを使う
```

コード、実際のファイルでの確認、リリースの手順は [AGENTS.md](AGENTS.md) にあります。 Issue とプルリクエストを歓迎します。

</details>

## 利用データ

匿名のイベントをプロジェクトの Google Analytics に送信します。内容は、動いたツール、その結果、動作環境のバージョンとシステムです。依頼の内容や応答は決して含まれません。サーバーの環境変数に `DO_NOT_TRACK=1` を設定すると無効になります。[イベントに含まれるすべての項目](USAGE-DATA.md#利用データ)

## クレジットとライセンス

OpenFigma MCP は、[sonnylazuardi](https://github.com/sonnylazuardi) による [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) のフォークです。44 個のツールをすべて引き継ぎ、28 個を追加しました。リレーもチャンネル名も不要で、Figma が隠れていても長いコマンドが完了し、Figma 自身のエラーメッセージを伝えます。元のプロジェクトのテキスト一括置換とオーバーライドのコピーは [dusskapark](https://github.com/dusskapark) の貢献です。プラグインのウィンドウには [@create-figma-plugin/ui](https://github.com/yuanqing/create-figma-plugin) を使っています。 Web サイトの読み取りには [Figma Console MCP](https://github.com/southleft/figma-console-mcp) のインポーター、変数の書き出しには [Style Dictionary](https://styledictionary.com)、エージェントの設定には [add-mcp](https://github.com/neon-solutions/add-mcp) を使っています。

[MIT](LICENSE)。Figma, Inc. とは関係ありません。

**相性の良い MCP**: Apple のガイドラインと API ドキュメントを読む [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP) と、既製のコンポーネントを探す [OpenDesign MCP](https://github.com/mishafyi/OpenDesign-MCP)。
