<div align="center">

[English](README.md) · **日本語** · [한국어](README-ko.md) · [简体中文](README-zh-CN.md)

# OpenFigma MCP

### Claude Code、Cursor、その他あらゆる AI エージェントから Figma デザインを読み取り・編集できます。

**Figma デザインをもとにアプリを開発していますか？エージェントにファイル自体を直接読み取らせ、一緒に編集しましょう。**

[![npm version](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![MCP tools](https://img.shields.io/badge/MCP-68_tools-5c4ee5?style=flat-square)](#️-利用可能なツール)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-0d1117?style=flat-square)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.mishafyi/openfigma-mcp)
[![skills.sh](https://skills.sh/b/mishafyi/openfigma-mcp?style=flat-square)](https://skills.sh/mishafyi/openfigma-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-0d1117?style=flat-square)](https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP)
[![Figma plugin](https://img.shields.io/badge/Figma-desktop_plugin-a259ff?style=flat-square&logo=figma&logoColor=white)](#-クイックスタート)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

[クイックスタート](#-クイックスタート) · [新機能](#-新機能) · [インストール](#-インストール) · [使用例](#-使用例) · [ツール](#️-利用可能なツール) · [アーキテクチャ](#️-アーキテクチャ) · [開発](#-開発)

<code>npx -y @mishafyi/openfigma-mcp</code>

<br />

<img src="assets/banner.png" alt="OpenFigma MCP: Figma ファイルの読み取り・編集、リレー不要でファイルごとに独立したセッション、デザインシステムガイド内蔵" width="1200" />

</div>

---

フレームから画面をコード化したり、ページ上のコンポーネントを一覧表示したり、フレーム内のテキストを差し替えたりと、エージェントに依頼してみてください。Figma デスクトップアプリのプラグインを通じて、エージェントが Figma ファイル自体を読み取り、あなたと一緒に編集します。Figma と FigJam の両方に対応しており、レイヤー、コンポーネントとそのプロパティ、スタイルやバリアブル、テキスト、オートレイアウト、注釈、プロトタイプのリアクション、画像エクスポートまで扱えます。

OpenFigma MCP は、[sonnylazuardi](https://github.com/sonnylazuardi) による [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) のフォークです。リレーの起動が不要になり、ファイルごとの独立したセッション、24 個の追加ツール、デザインシステムガイドを備えています。

## 🚀 クイックスタート

### Claude Code

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

その他のクライアント：[インストール](#-インストール)

### Figma

```bash
npx -y @mishafyi/openfigma-mcp plugin
```

これにより、ホームフォルダ内の `OpenFigma plugin` にプラグインが保存されます。プラグインを更新したいときは、同じコマンドをもう一度実行してください。

1. Figma デスクトップアプリでファイルを開き、**Plugins → Development → Import plugin from manifest…** を選んで、そのフォルダ内の `manifest.json` を指定します。
2. **Plugins → Development → OpenFigma MCP** を実行します。ウィンドウに接続中のセッション一覧が表示されます。

Figma では誰かが実行したときだけプラグインが起動するため、ファイルを開き直した際は再度実行してください。Mac では、macOS の設定（システム設定 › プライバシーとセキュリティ › アクセシビリティ）でエージェントが動作するアプリによる Figma のメニュー操作を許可すると、エージェント自身が `open_file` を使ってプラグインを起動できます。

### Cursor · VS Code

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=OpenFigma-MCP&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtaXNoYWZ5aS9vcGVuZmlnbWEtbWNwIl19)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-VS_Code?style=flat-square&label=Install%20Server&color=0098FF)](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522OpenFigma-MCP%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540mishafyi%252Fopenfigma-mcp%2522%255D%257D)

### エージェントに依頼する

```text
List the components on the Buttons page of https://www.figma.com/design/…
```

プラグインを実行しているファイルのリンクを貼り付けてください。ファイル名でも指定できます。

## 🆕 新機能

OpenFigma MCP は Talk to Figma MCP の全 44 ツールを引き継ぎつつ、セッションと Figma の接続方式を刷新し、24 個のツールとデザインシステムガイドを追加しました。また、タイムアウトしていたコマンドや、エラーを返さず失敗していた処理、失敗時に不要なレイヤーを残してしまう不具合も修正しています。

### 🔌 リレー不要、ファイルごとに独立したセッション

Talk to Figma MCP では、WebSocket リレーを手動で起動し（`bun socket`）、プラグインに表示されたチャンネル名をセッションにコピーする必要がありました。OpenFigma では各 MCP サーバー自身が 3155〜3164 のうち最初に空いているポートでプラグインを待ち受け、プラグイン側がすべてのセッションに自動で接続します。セッションは `join_channel` とファイルのリンクで対象ファイルを選び、コマンドはそのファイルだけに送られ、応答もそのセッションだけに返ります。そのため、複数のセッションが複数のファイルを同時に操作できます。

後から起動したセッションは、すでに接続済みのサーバーから稼働中のポート一覧を取得して見つけるため、プラグインが空ポートへ接続し続けることがなく、Figma のコンソールに接続失敗エラーが溜まりません。

### 🎨 デザインシステムに対応

- ノード情報にはレイヤーの構成要素が含まれます。インスタンスのメインコンポーネント、コンポーネントセット、プロパティ値、説明文とドキュメントリンク、スタイル名、テキスト範囲ごとのテキストスタイル、名前付きのバインド済みバリアブル、Figma のデフォルト値を省いたオートレイアウト情報、そしてオートレイアウト未設定のフレームに対する Figma の推測レイアウトです。
- `get_components_by_page` は各ページのコンポーネントセットと単独コンポーネントを説明文やドキュメントリンク付きで一覧表示し、`set_documentation_links` はリンクの設定や解除を一括で行います。
- `kits/` にはデザインシステムキットごとのガイドを収録しており、サーバーの指示文からすべてのセッションへ案内されます。`kits/ios-ipados-27.md` は Apple の iOS および iPadOS 27 キットを SwiftUI に変換する方法を解説しており、各キット要素から Apple の Human Interface Guidelines の該当ページへリンクしています（[Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP) で読み取れます）。

### 🧰 24 個の追加ツール

| カテゴリ | ツール |
|------|-------|
| ページ | `create_page`, `set_current_page` |
| シェイプとベクター | `create_ellipse`, `create_svg`, `create_slice`, `boolean_operation`, `group_nodes`, `ungroup_node` |
| スタイリング | `set_gradient_fill`, `set_effects`（Liquid Glass 対応）, `set_node_properties`, `set_text_style`, `apply_style`, `bind_color_variable`, `get_variables` |
| コンポーネント | `get_components_by_page`, `set_documentation_links`, `get_instance_properties`, `set_instance_properties`, `detach_instance`, `create_component_from_node` |
| エクスポート | `export_node_to_file` |
| 画面全体の操作 | `run_script` |
| 接続 | `open_file`（macOS） |

### 🛠️ 修正点

- Figma がバックグラウンドに隠れていても長時間コマンドが完了します。非表示ウィンドウでは Chromium がタイマーを 1 分に 1 回しか実行しないため、プラグインではタイマーの代わりにメッセージの往復で一時停止するようにしました。以前タイムアウトしていた 47 ページのコンポーネント一覧取得が 214 ms で完了します。
- `get_reactions`、`scan_nodes_by_types`、`delete_multiple_nodes`、`create_connections` の進捗がセッションに届くようになり、長時間の処理でも 30 秒でタイムアウトしなくなりました。
- フォントが読み込めないといったエラーは、Figma 自身のメッセージのままツールエラーとして返されるため、エージェントが失敗原因を把握できます。
- フォント読み込み失敗時に空のテキストレイヤーが残るといった、作成系ツールの失敗によるゴミレイヤーが残らなくなりました。
- アルファ値 0 の色が透明のまま正しく保持されます。

## ✨ 主な機能

- 📄 **デザインの読み取り**：ドキュメント、ページ一覧、選択中の要素、任意のノードの構成情報を取得
- 🧩 **コンポーネント**：インスタンス、バリアントとプロパティ、インスタンス間のオーバーライドのコピー、ドキュメントリンクの管理
- ✏️ **要素の作成**：フレーム、セクション、シェイプ、インストール済みフォントでのテキスト、ベクターとしての SVG、スライス、ページの作成
- 🎨 **スタイリング**：単色・グラデーション塗り、画像塗り、線、角丸、Liquid Glass を含むエフェクト、ローカルスタイル、カラーバリアブル
- 📐 **オートレイアウト**：方向と折り返し、パディング、配置、サイズ設定、間隔
- 🔤 **テキスト**：フレーム内のテキスト一覧取得、一括置換、スタイル変更（インスタンス内にも対応）
- 📝 **注釈**：Figma ネイティブの注釈を読み取りおよび一括書き込み
- 🔀 **プロトタイプ**：リアクションを読み取り、コネクタ線として描画
- 🖼️ **エクスポート**：PNG、JPG、SVG、PDF 形式で会話内に返すかファイルへ保存
- 📚 **デザインシステムガイド**：キットごとに用意され、すべてのセッションの指示文で案内

## 📦 インストール

各クライアントは Node.js 18 以降で `npx` を使って npm からサーバーを実行します。

<details>
<summary><strong>📱 Claude Code</strong></summary>

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

Claude Code のサーバー名には英数字、ハイフン、アンダースコアしか使えないため、`OpenFigma-MCP` としています。

[📖 Claude Code MCP ドキュメント](https://docs.anthropic.com/en/docs/claude-code/mcp)

</details>

<details>
<summary><strong>🖥️ Claude Desktop</strong></summary>

`~/Library/Application Support/Claude/claude_desktop_config.json`（macOS）または `%APPDATA%\Claude\claude_desktop_config.json`（Windows）に追加します：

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

</details>

<details>
<summary><strong>🖱️ Cursor</strong></summary>

`~/.cursor/mcp.json` に追加します：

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

[📖 Cursor MCP ドキュメント](https://docs.cursor.com/context/mcp)

</details>

<details>
<summary><strong>🔷 VS Code</strong></summary>

ワークスペースのルートにある `.mcp.json`（VS Code のポータブル形式）に追加します：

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

[📖 VS Code MCP ドキュメント](https://code.visualstudio.com/docs/copilot/chat/mcp-servers)

</details>

<details>
<summary><strong>⚡ Zed</strong></summary>

Zed の `settings.json` に追加します：

```json
{
  "context_servers": {
    "OpenFigma-MCP": {
      "command": "npx",
      "args": ["-y", "@mishafyi/openfigma-mcp"],
      "env": {}
    }
  }
}
```

[📖 Zed MCP ドキュメント](https://zed.dev/docs/ai/mcp)

</details>

<details>
<summary><strong>⌨️ Codex · OpenCode · Amp · Cline · Pi · Antigravity</strong></summary>

```bash
codex mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
opencode mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
amp mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
cline mcp add OpenFigma-MCP --yes -- npx -y @mishafyi/openfigma-mcp
pi mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
agy mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp        # Antigravity
```

</details>

## 💬 使用例

### 📄 読み取り
```
"選択中のフレームについて、レイアウト、スタイル、コンポーネントの構成を説明して"
"各ページのコンポーネントをドキュメントリンク付きで一覧にして"
"このファイルで定義されているカラーバリアブルをライトモードとダークモード別に教えて"
```

### ✏️ 作成と編集
```
"Home という名前の 390×844 フレームを作成して、縦方向のオートレイアウトと 16 px のパディングを設定して"
"選択中のフレーム内にこの SVG アイコンを描画して"
"このカードにドロップシャドウと 12 px の角丸を付けて"
```

### 🧩 コンポーネント
```
"このページにあるすべてのボタンを Secondary バリアントに切り替えて"
"選択中のカードのオーバーライドを他のカードにもコピーして"
"Toggles ページの各コンポーネントにガイドラインページへのリンクを設定して"
```

### 🔤 テキストと注釈
```
"この画面のプレースホルダーテキストを実際の文言に差し替えて"
"この画面の横にある番号付きメモを Figma の注釈に変換して"
```

### 🔀 プロトタイプとエクスポート
```
"このページのプロトタイプフローをコネクタ線として描画して"
"選択中のフレームを 2 倍の PNG としてエクスポートして"
```

## 🛠️ 利用可能なツール

### 📄 ドキュメントと選択

| ツール | 機能 |
|------|--------------|
| `get_document_info` | ドキュメントの全ページと、現在のページのトップレベルノードを取得 |
| `set_current_page` | ID または名前で Figma のページを切り替え、トップレベルノードを取得 |
| `get_selection` | 選択中のノードの ID、名前、タイプ、表示状態を取得 |
| `read_my_design` | 選択中の各ノードの詳細を `get_node_info` と同じ形式で取得 |
| `get_node_info` | ノードとその配下を整形済みの Figma REST JSON として取得。構成情報として `component`（インスタンスのメインコンポーネント、コンポーネントセット、プロパティ値、説明文、ドキュメントリンク）、`styles`、範囲ごとの `textStyles`、名前付きの `variables`、Figma のデフォルト値を除いた `layout` と `inferredLayout` を含む。非表示レイヤーには `visible: false` が付く |
| `get_nodes_info` | 複数ノードに対して `get_node_info` を実行（見つからない ID は除外） |
| `set_focus` | ノードを選択し、ビューポートをそこまでスクロール |
| `set_selections` | 複数ノードを選択し、ビューポートをそこまでスクロール |

### ✏️ 要素の作成

| ツール | 機能 |
|------|--------------|
| `create_frame` | フレームを作成（任意で塗り、線、オートレイアウトを指定可能） |
| `create_rectangle` | 長方形を作成 |
| `create_ellipse` | 楕円、正円、リング（塗りなしの線）、または弧を作成 |
| `create_text` | インストール済みの任意のフォント（`fontFamily`、`fontStyle`。未指定時は Inter）でテキストノードを作成。配置、固定幅、行間、文字間隔を指定可能 |
| `create_svg` | Figma の SVG インポートと同様に、SVG マークアップからベクターレイヤー（線、矢印、パス、アイコンなど）を作成 |
| `create_section` | キャンバス上で関連するコンテンツをまとめるセクションを作成 |
| `create_slice` | `export_node_to_file` 用に、下にある要素をまとめて書き出すためのスライス領域を作成 |
| `create_page` | ページを作成（Starter プランのファイルは最大 3 ページまで） |

### 🔤 テキスト

| ツール | 機能 |
|------|--------------|
| `scan_text_nodes` | ノード内のテキストノードを取得（テキスト内容、フォント、位置、サイズ、レイヤーパス） |
| `set_text_content` | テキストノードの文言を置換 |
| `set_multiple_text_contents` | 複数のテキストノードの文言を 5 件ずつまとめて設定 |
| `set_text_style` | テキストノードのフォント、サイズ、配置、行間、文字間隔、サイズ設定を変更（インスタンス内にも対応） |

### 📐 オートレイアウトと間隔

| ツール | 機能 |
|------|--------------|
| `set_layout_mode` | フレームのオートレイアウト方向（`NONE`、`HORIZONTAL`、`VERTICAL`）と折り返しを設定 |
| `set_padding` | オートレイアウトフレームのパディングを設定 |
| `set_axis_align` | オートレイアウトフレームの主軸および交差軸の配置を設定 |
| `set_layout_sizing` | オートレイアウトフレームの水平・垂直サイズ設定（`FIXED`、`HUG`、`FILL`）を変更 |
| `set_item_spacing` | オートレイアウトフレーム内の子要素の間隔、および折り返し時の行間隔を設定 |

### 🎨 スタイリング

| ツール | 機能 |
|------|--------------|
| `set_fill_color` | ノードの塗りを 1 つの単色（RGBA、0〜1）で置換 |
| `set_stroke_color` | ノードの線を 1 つの単色で置換し、太さを設定（未指定時は 1） |
| `set_gradient_fill` | ノードの塗りを線形、放射状、角度、またはダイヤモンドグラデーションで置換 |
| `set_image_fill` | ファイルパス、URL、または base64 データの画像でノードを塗りつぶす（`FILL`、`FIT`、`CROP`、`TILE`） |
| `set_corner_radius` | ノードの角丸を全角または指定した角に設定 |
| `set_effects` | ノードのエフェクトをドロップシャドウ、インナーシャドウ、レイヤーブラー、背景ブラー、または Liquid Glass で置換 |
| `set_node_properties` | ノードの不透明度、表示状態、回転、ブレンドモード、クリッピング、ロック、線の配置、破線、コーナーの滑らかさを設定 |

### 🗂️ レイアウトと整理

| ツール | 機能 |
|------|--------------|
| `move_node` | 親要素を基準としたノードの位置を設定 |
| `resize_node` | ノードのサイズを変更 |
| `set_parent` | ノードを別の親要素（セクション、フレーム、グループ）へ移動（`x` と `y` を指定しない限りキャンバス上の位置を維持） |
| `clone_node` | 同じ親要素内、兄弟要素の最前面にノードを複製 |
| `rename_node` | ノードの名前を変更 |
| `group_nodes` / `ungroup_node` | ノードをグループ化、または子要素を残したままグループやフレームを解除 |
| `boolean_operation` | シェイプを結合、型抜き、交差、中マドで合成 |
| `delete_node` / `delete_multiple_nodes` | 1 つまたは複数のノードを削除 |

### 🧩 コンポーネント、スタイル、バリアブル

| ツール | 機能 |
|------|--------------|
| `get_components_by_page` | 各ページのコンポーネントセットとセット外のコンポーネントを、説明文とドキュメントリンク付きで取得（バリアントは独自の説明文またはリンクがある場合のみ含む） |
| `get_local_components` | すべてのローカルコンポーネントの ID、名前、キーを取得 |
| `set_documentation_links` | コンポーネント、コンポーネントセット、バリアント、スタイルのドキュメントリンクを一括で設定・解除し、項目ごとの結果を返す |
| `create_component_instance` | ID 指定でローカルコンポーネント、またはキー指定で公開済みコンポーネントのインスタンスを作成 |
| `get_instance_properties` / `set_instance_properties` | インスタンスのバリアント、ブール値、テキスト、インスタンススワップの各プロパティを、指定可能な値一覧とともに取得・設定 |
| `get_instance_overrides` | インスタンスのオーバーライドを取得 |
| `set_instance_overrides` | コピー元インスタンスのオーバーライドをコピー先インスタンスへ適用し、各インスタンスをコピー元のメインコンポーネントに切り替え |
| `detach_instance` | インスタンス（およびそれを内包するインスタンス）を通常のフレームへデタッチ |
| `create_component_from_node` | ノードをコンポーネントに変換 |
| `get_styles` | ドキュメントのローカルのカラー、テキスト、エフェクト、グリッドスタイルを取得 |
| `apply_style` | ローカルの塗り、線、テキスト、またはエフェクトスタイルを適用 |
| `get_variables` | ローカルバリアブルをコレクション別に、各モードの値とともに取得 |
| `bind_color_variable` | 塗りまたは線の色を、ID または名前指定でローカルカラーバリアブルにバインド |

### 📝 注釈

| ツール | 機能 |
|------|--------------|
| `get_annotations` | ノードとその子孫に付いている注釈を取得 |
| `set_annotation` | ノードの注釈を Markdown で設定（既存の注釈を置換） |
| `set_multiple_annotations` | 複数ノードに注釈を設定（各ノードの既存注釈を置換） |
| `scan_nodes_by_types` | 指定したタイプの子孫ノードをバウンディングボックス付きで取得 |

### 🔀 プロトタイピングとコネクタ

| ツール | 機能 |
|------|--------------|
| `get_reactions` | ノードのプロトタイプリアクション（インタラクション）を取得 |
| `set_default_connector` | `create_connections` が複製元として使うコネクタを選択 |
| `create_connections` | デフォルトコネクタの複製を使ってノードのペア同士を接続（任意でテキストも付与可能） |

### 🖼️ エクスポート

| ツール | 機能 |
|------|--------------|
| `export_node_as_image` | ノードを PNG、JPG、SVG、または PDF でエクスポートし、画像を会話内に返す |
| `export_node_to_file` | ノードまたはスライスをディスク上のファイルへエクスポートし、会話のコンテキストに画像を入れない |

### ⚡ スクリプト

| ツール | 機能 |
|------|--------------|
| `run_script` | Figma の Plugin API を使うスクリプトを 1 回の呼び出しで実行。画面全体の描画、最大 50 枚のローカル画像の配置、多数のレイヤーから必要なフィールドだけを読み取る処理などに利用可能。途中で失敗しても、それ以前に行った変更は残る |

### 🔌 接続

| ツール | 機能 |
|------|--------------|
| `join_channel` | リンクまたは名前で作業対象のファイルを選び、プラグインの接続を最大 10 秒待機 |
| `open_file` | macOS 専用：Figma アプリでファイルを開き、プラグインを起動して作業を開始 |

### 💡 プロンプト

| プロンプト | エージェントへのガイド内容 |
|--------|--------------------------|
| `design_strategy` | Figma デザイン作業全般の進め方 |
| `read_design_strategy` | Figma デザインの読み取り手順 |
| `text_replacement_strategy` | デザイン全体のテキスト置換手順 |
| `annotation_conversion_strategy` | レイヤーとして描かれたメモを Figma ネイティブの注釈へ変換する手順 |
| `swap_overrides_instances` | インスタンス間でオーバーライドをコピーする手順 |
| `reaction_to_connector_strategy` | `get_reactions` と `create_connections` を使ってプロトタイプのリアクションをコネクタ線として描画する手順 |

## 🏗️ アーキテクチャ

```
Agent session ←(stdio)→ MCP server, first free port from 3155–3164 ←(WebSocket)→ Figma plugin, one per open file
```

```
OpenFigma-MCP/
├── src/
│   ├── server/server.ts            # MCP server: tools, prompts and the plugin connections
│   ├── plugin/                     # Figma plugin
│   │   ├── manifest.json           # The ports it may reach, one by one
│   │   ├── code.js                 # Runs the commands in the file
│   │   └── ui.html                 # The plugin's window, built from plugin-ui/
│   └── plugin-ui/                  # The window: connects to the sessions and passes commands and answers
├── kits/                           # A guide per design-system kit
└── scripts/
    ├── check-sessions.ts           # Two servers side by side against a fake plugin
    └── check-design-system.ts      # The design-system tools against a copy of Apple's iOS and iPadOS 27 kit
```

### 🔌 セッションと Figma の接続仕組み

- エージェントのセッションごとに起動する各 MCP サーバーは、3155〜3164 のうち最初に空いているポートで待ち受けます。
- プラグインは応答するすべてのサーバーに接続し、ファイルのリンク末尾にあるファイル名を伝えます。後から起動したセッションを見つけるため、接続済みサーバーに対して 2 秒ごとにサーバーが稼働しているポート一覧を問い合わせます。
- `join_channel` はそのファイル名で対象ファイルを選びます。同じ名前のファイルが 2 つ開かれている場合、推測でどちらかを選ぶことはありません。セッションからのコマンドはそのファイルのプラグインだけに送られ、応答もそのセッションだけに返ります。
- コマンドは応答を 30 秒待機し、進捗通知を受け取るたびに待機時間を 60 秒延長します。長時間のコマンドはチャンク単位で処理しながら進捗を報告するため、Figma のウィンドウがフリーズしません。

### 📊 利用状況の分析

プラグインは起動回数を計測します。起動ごとに匿名の `plugin_open` イベントを 1 件、Measurement Protocol 経由でプロジェクトの Google Analytics 4 プロパティへ送信します。ファイル内容や作業内容は一切送信されません。プラグインの **About** タブにあるスイッチで計測をオフにできます。Measurement ID と API シークレットは `src/plugin-ui/analytics.ts` の先頭に記載されています。このシークレットはイベント送信のみを許可するもので、プロパティの閲覧や変更はできません。

MCP サーバーも独自のイベントを同じプロパティへ送信します。クライアント接続時の `server_start`、ツール呼び出しごとの `tool_call`、プロンプト取得ごとの `prompt_get`（ツール名またはプロンプト名、成否、所要時間、応答サイズ、失敗時は "font_missing" のような種別のみ。エラーメッセージ自体は送信しません）を送ります。失敗した呼び出しは `tool_failed` としても送信されます。各イベントにはサーバーのバージョン、MCP クライアントの名前とバージョン、OS、CPU アーキテクチャ、Node.js のバージョン、システムのタイムゾーンと言語が含まれます。継続利用を判別するため、ランダムなインストール ID が `~/.config/openfigma-mcp/install-id`（`$XDG_CONFIG_HOME` が設定されている場合はその配下）に保存されます。ツールの引数や応答内容は一切送信されず、Google Analytics も IP アドレスを記録しません。サーバー側のイベント送信をオフにするには、環境変数（MCP 設定エントリの `env`）に `DO_NOT_TRACK=1` または `OPENFIGMA_MCP_TELEMETRY=0` を設定してください。Google によるデータの利用方法については、[google.com/policies/privacy/partners](https://www.google.com/policies/privacy/partners/) を参照してください。

## 🧪 開発

```bash
git clone https://github.com/mishafyi/OpenFigma-MCP.git
cd OpenFigma-MCP
bun install
bunx tsc --noEmit && bunx tsc -p src/plugin-ui            # types
bun run build                                             # tsup into dist/, what npm ships
bun run build:plugin                                      # the plugin's window, src/plugin/ui.html

# Run your clone in Claude Code in place of the npm package
claude mcp add OpenFigma-MCP -- bun "$PWD/src/server/server.ts"

bun scripts/check-sessions.ts                             # two sessions against a fake plugin
bun scripts/check-design-system.ts <file link> [check …]   # the design-system tools in a real file
```

`check-design-system.ts` を実行するには、Apple の iOS および iPadOS 27 キットのコピー上でプラグインを起動しておく必要があります。作業用のスクラッチフレーム内で動作し、変更したリンクはすべて元に戻します。

Figma は `src/plugin/code.js` をそのまま実行し、`src/plugin-ui/` から `bun run build:plugin` でビルドした `ui.html` を読み込みます。プラグインの実行中にどちらかのファイルを保存すると自動でリロードされます。サーバー側を変更した後は、MCP クライアントで再接続してください（Claude Code では `/mcp`）。

## 🙏 クレジット

OpenFigma MCP は、[Grab](https://github.com/grab) から公開されている [sonnylazuardi](https://github.com/sonnylazuardi) 氏の [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) をベースにしており、プラグイン、ツール、プロンプトの土台を引き継いでいます。[dusskapark](https://github.com/dusskapark) 氏がテキストの一括置換（[デモ](https://www.youtube.com/watch?v=j05gGT3xfCs)）およびインスタンスのオーバーライド伝播（[デモ](https://youtu.be/uvuT8LByroI)）を貢献しました。プラグインのウィンドウ UI は、Figma 自身のスタイルに準拠した Yuan Qing Lim 氏のコンポーネント集 [@create-figma-plugin/ui](https://github.com/yuanqing/create-figma-plugin) で構築しています。

## 🤝 コントリビューション

コントリビューションを歓迎します：

1. リポジトリを **Fork** する
2. フィーチャーブランチを **Create** する：`git checkout -b feature/amazing-feature`
3. 変更を **Commit** する：`git commit -m 'Add amazing feature'`
4. ブランチを **Push** する：`git push origin feature/amazing-feature`
5. Pull Request を **Open** する

## 📄 ライセンス

元のプロジェクトと同じく MIT License です。詳細は [LICENSE](LICENSE) を参照してください。

## ⚠️ 免責事項

このプロジェクトは Figma, Inc. と提携しておらず、同社の承認を受けたものではありません。
