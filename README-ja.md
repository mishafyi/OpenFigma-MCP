<div align="center">

[English](README.md) · **日本語** · [한국어](README-ko.md) · [简体中文](README-zh-CN.md)

# OpenFigma MCP

### Claude Code、Cursor、その他の AI エージェントが Figma デザインを読み取り・編集。

**Figma のデザインからアプリを構築していますか？エージェント自身にファイルを読み取らせ、一緒に編集させましょう。**

[![npm version](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![MCP tools](https://img.shields.io/badge/MCP-66_tools-5c4ee5?style=flat-square)](#️-available-tools)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-0d1117?style=flat-square)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.mishafyi/openfigma-mcp)
[![skills.sh](https://skills.sh/b/mishafyi/openfigma-mcp?style=flat-square)](https://skills.sh/mishafyi/openfigma-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-0d1117?style=flat-square)](https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP)
[![Figma plugin](https://img.shields.io/badge/Figma-desktop_plugin-a259ff?style=flat-square&logo=figma&logoColor=white)](#-quick-start)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

[クイックスタート](#-quick-start) · [新機能](#-whats-new) · [インストール](#-installation) · [使用例](#-usage-examples) · [ツール](#️-available-tools) · [アーキテクチャ](#️-architecture) · [開発](#-development)

<code>npx -y @mishafyi/openfigma-mcp</code>

<br />

<img src="assets/banner.png" alt="OpenFigma MCP: Figma ファイルの読み取りと編集、リレー不要のファイル単位セッション、デザインシステムガイド内蔵" width="1200" />

</div>

---

フレームから画面をコーディングする、ページのコンポーネントを一覧にする、フレーム内のテキストを置き換えるといった作業をエージェントに頼むと、エージェント自身が Figma ファイルを読み取り、Figma デスクトップアプリ上のプラグインを通じてあなたと一緒に編集します。Figma および FigJam ファイルのレイヤー、コンポーネントとそのプロパティ、スタイルとバリアブル、テキスト、オートレイアウト、注釈（アノテーション）、プロトタイプのリアクション、画像としてのエクスポートに対応しています。

OpenFigma MCP は [sonnylazuardi](https://github.com/sonnylazuardi) 氏による [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) のフォークであり、リレーサーバーの起動が不要で、ファイルごとのセッション管理、22 個の追加ツール、デザインシステムガイドを備えています。

## 🚀 Quick Start

### Claude Code

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

その他のクライアント：[インストール](#-installation)を参照してください。

### Figma

```bash
npx -y @mishafyi/openfigma-mcp plugin
```

プラグインがホームフォルダの `OpenFigma plugin` に保存されます。もう一度実行すると更新されます。

1. Figma デスクトップアプリでファイルを開き、**Plugins → Development → Import plugin from manifest…** から、そのフォルダの `manifest.json` を選択します。
2. **Plugins → Development → OpenFigma MCP** を実行します。ウィンドウには接続中のセッション一覧が表示されます。

Figma のプラグインは手動で実行したときにのみ起動します。ファイルを再度開いた場合は、プラグインをもう一度実行してください。

### Cursor · VS Code

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=OpenFigma-MCP&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtaXNoYWZ5aS9vcGVuZmlnbWEtbWNwIl19)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-VS_Code?style=flat-square&label=Install%20Server&color=0098FF)](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522OpenFigma-MCP%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540mishafyi%252Fopenfigma-mcp%2522%255D%257D)

### エージェントに指示する

```text
List the components on the Buttons page of https://www.figma.com/design/…
```

プラグインを実行しているファイルのリンクを貼り付けてください。ファイル名でも指定できます。

## 🆕 What's New

OpenFigma MCP は Talk to Figma MCP の全 44 ツールを引き継ぎつつ、セッションから Figma への接続方法を刷新し、22 個のツールとデザインシステムガイドを追加しました。また、コマンドのタイムアウトや無言の失敗、失敗時に不要なレイヤーが残る問題も修正されています。

### 🔌 リレー不要、ファイルごとのセッション

Talk to Figma MCP では、WebSocket リレーを手動で起動（`bun socket`）し、プラグインからセッションへチャンネル名をコピーする必要がありました。OpenFigma では、各 MCP サーバー自身が 3155 から 3164 までの最初の空きポートでプラグインからの接続を待ち受け、プラグインが自動的にすべてのセッションへ接続します。セッションは `join_channel` とファイルのリンクを使って対象ファイルを選択します。コマンドはそのファイルにのみ送信され、応答もそのセッションにのみ返されるため、複数のセッションで複数のファイルを同時に操作できます。

後から起動したセッションは、すでに接続済みのサーバー（稼働中のサーバーポート一覧を保持）を通じて検出されるため、プラグインが空のポートへ接続を試み続けることがなく、Figma のコンソールに失敗ログが出力されません。

### 🎨 デザインシステムへの対応

- ノード情報からレイヤーの構成要素を把握できます：インスタンスのメインコンポーネント、コンポーネントセット、プロパティ値、説明、ドキュメントリンク、スタイル名、範囲ごとのテキストスタイル、名前によるバインド済みバリアブル、Figma のデフォルト値を省いたオートレイアウト、およびオートレイアウト未設定フレームに対する Figma の推測オートレイアウト。
- `get_components_by_page` は各ページのコンポーネントセットと単独コンポーネントを、説明やドキュメントリンクとともに一覧表示します。`set_documentation_links` はリンクの一括設定・クリアを行います。
- `kits/` にはデザインシステムキットごとのガイドが格納されており、サーバーの指示（instructions）によってすべてのセッションから参照されます。`kits/ios-ipados-27.md` には Apple の iOS and iPadOS 27 キットを SwiftUI に変換する方法が記載されており、各キット要素は [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP) が読み取れる Apple の Human Interface Guidelines の該当ページへリンクしています。

### 🧰 22 個の追加ツール

| 領域 | ツール |
|------|-------|
| ページ | `create_page`, `set_current_page` |
| シェイプとベクター | `create_ellipse`, `create_svg`, `create_slice`, `boolean_operation`, `group_nodes`, `ungroup_node` |
| スタイリング | `set_gradient_fill`, `set_effects`（Liquid Glass を含む）, `set_node_properties`, `set_text_style`, `apply_style`, `bind_color_variable`, `get_variables` |
| コンポーネント | `get_components_by_page`, `set_documentation_links`, `get_instance_properties`, `set_instance_properties`, `detach_instance`, `create_component_from_node` |
| エクスポート | `export_node_to_file` |

### 🛠️ 修正点

- Figma が非表示の状態でも時間のかかるコマンドが完了します：非表示ウィンドウ内の Chromium ではタイマーが 1 分に 1 回しか実行されないため、プラグインはタイマーの代わりにメッセージの往復を利用して一時停止します。以前はタイムアウトしていた 47 ページ分のコンポーネント一覧取得が 214 ms で完了します。
- `get_reactions`、`scan_nodes_by_types`、`delete_multiple_nodes`、`create_connections` の進捗状況がセッションに届くため、長時間の処理でも 30 秒でタイムアウトしません。
- フォントを読み込めない場合などのエラーは、Figma 自身のメッセージおよびツールエラーとして返されるため、エージェントは何が失敗したかを把握できます。
- フォントを読み込めないときに空のテキストレイヤーが残るなど、作成系ツールが失敗した際に不要な要素を残しません。
- アルファ値が 0 のカラーは透明のまま維持されます。

## ✨ Features

- 📄 **デザインの読み取り**：ドキュメント、ページ、選択範囲、および任意のノードとその構成要素
- 🧩 **コンポーネント**：インスタンス、バリアントとプロパティ、インスタンス間でのオーバーライドのコピー、ドキュメントリンク
- ✏️ **作成**：フレーム、セクション、シェイプ、任意のインストール済みフォントでのテキスト、ベクターとしての SVG、スライス、ページ
- 🎨 **スタイル**：単色およびグラデーションの塗り、画像、線（ストローク）、角丸半径、Liquid Glass を含むエフェクト、ローカルスタイル、カラーバリアブル
- 📐 **オートレイアウト**：方向と折り返し、パディング、配置、サイズ設定、間隔
- 🔤 **テキスト**：フレーム内のテキスト一覧取得、一括置換とスタイル変更（インスタンス内部にも対応）
- 📝 **注釈（アノテーション）**：Figma ネイティブの注釈の一括読み取り・書き込み
- 🔀 **プロトタイプ**：リアクションの読み取りとコネクター線としての描画
- 🖼️ **エクスポート**：PNG、JPG、SVG、または PDF を会話内またはファイルへ出力
- 📚 **デザインシステムガイド**：キットごとに用意され、すべてのセッションの指示で案内

## 📦 Installation

各クライアントは Node.js 18 以降で `npx` を使って npm からサーバーを実行します。

<details>
<summary><strong>📱 Claude Code</strong></summary>

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

Claude Code のサーバー名には英数字、ハイフン、アンダースコアのみが使用できるため、`OpenFigma-MCP` としています。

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

## 💬 Usage Examples

### 📄 読み取り
```
"選択中のフレームについて、レイアウト、スタイル、コンポーネントを説明して"
"各ページのコンポーネントをドキュメントリンクと一緒に一覧表示して"
"このファイルで定義されているライトモードとダークモードのカラーバリアブルは？"
```

### ✏️ 作成と編集
```
"縦方向のオートレイアウトと 16 px のパディングを持つ、390×844 の Home という名前のフレームを作成して"
"選択中のフレームの中にこの SVG アイコンを描画して"
"カードにドロップシャドウと 12 px の角丸を設定して"
```

### 🧩 コンポーネント
```
"このページにあるすべてのボタンを Secondary バリアントに切り替えて"
"選択中のカードのオーバーライドを他のカードにコピーして"
"Toggles ページの各コンポーネントにガイドラインページへのリンクを設定して"
```

### 🔤 テキストと注釈
```
"この画面のプレースホルダーテキストを実際の文言に置き換えて"
"この画面の横にある番号付きメモを Figma の注釈に変換して"
```

### 🔀 プロトタイプとエクスポート
```
"このページのプロトタイプフローをコネクター線として描画して"
"選択中のフレームを 2x の PNG としてエクスポートして"
```

## 🛠️ Available Tools

### 📄 ドキュメントと選択範囲

| ツール | 機能 |
|------|--------------|
| `get_document_info` | ドキュメントの全ページと、現在のページのトップレベルノードを取得します |
| `set_current_page` | ID または名前で Figma のページを切り替え、そのトップレベルノードを取得します |
| `get_selection` | 選択中のノード（ID、名前、タイプ、表示状態）を取得します |
| `read_my_design` | 選択中の各ノードの詳細を `get_node_info` と同じ形式で取得します |
| `get_node_info` | ノードとそのサブツリーを Figma の REST JSON 形式（簡略化済み）で取得し、構成要素も含めます：`component`（インスタンスのメインコンポーネント、コンポーネントセット、プロパティ値、説明、ドキュメントリンク）、`styles`、範囲ごとの `textStyles`、名前による `variables`、Figma のデフォルト値を省いた `layout` と `inferredLayout`。非表示レイヤーには `visible: false` が付きます |
| `get_nodes_info` | 複数のノードに対して `get_node_info` を実行します。見つからない ID は除外されます |
| `set_focus` | ノードを選択し、そこへビューポートをスクロールします |
| `set_selections` | 複数のノードを選択し、そこへビューポートをスクロールします |

### ✏️ 要素の作成

| ツール | 機能 |
|------|--------------|
| `create_frame` | フレームを作成します（オプションで塗り、線、オートレイアウトを設定可能） |
| `create_rectangle` | 長方形を作成します |
| `create_ellipse` | 楕円、円、リング（塗りなしの線）、または円弧を作成します |
| `create_text` | 任意のインストール済みフォント（`fontFamily`, `fontStyle`、未設定時は Inter）でテキストノードを作成します。配置、固定幅、行の高さ、文字間隔に対応しています |
| `create_svg` | Figma の SVG インポートと同様に、SVG マークアップからベクターレイヤー（線、矢印、パス、アイコン）を作成します |
| `create_section` | キャンバス上の関連コンテンツをまとめるセクションを作成します |
| `create_slice` | `export_node_to_file` 用に、下にある要素を対象とするエクスポート領域（スライス）を作成します |
| `create_page` | ページを作成します（Starter プランのファイルは 3 ページまで） |

### 🔤 テキスト

| ツール | 機能 |
|------|--------------|
| `scan_text_nodes` | ノード内のテキストノード（テキスト、フォント、位置、サイズ、レイヤーパス）を検索します |
| `set_text_content` | テキストノードのテキストを置き換えます |
| `set_multiple_text_contents` | 複数のテキストノードのテキストを 5 件ずつ設定します |
| `set_text_style` | テキストノードのフォント、サイズ、配置、行の高さ、文字間隔、サイズ設定を変更します（インスタンス内部にも対応） |

### 📐 オートレイアウトと間隔

| ツール | 機能 |
|------|--------------|
| `set_layout_mode` | フレームのオートレイアウト方向（`NONE`, `HORIZONTAL`, `VERTICAL`）と折り返しを設定します |
| `set_padding` | オートレイアウトフレームのパディングを設定します |
| `set_axis_align` | オートレイアウトフレームの主軸および交差軸の配置を設定します |
| `set_layout_sizing` | オートレイアウトフレームの水平および垂直サイズ設定（`FIXED`, `HUG`, `FILL`）を設定します |
| `set_item_spacing` | オートレイアウトフレームの子要素間の間隔と、折り返された行間の間隔を設定します |

### 🎨 スタイリング

| ツール | 機能 |
|------|--------------|
| `set_fill_color` | ノードの塗りを 1 つの単色（RGBA、0–1）に置き換えます |
| `set_stroke_color` | ノードの線を 1 つの単色に置き換え、太さを設定します（未設定時は 1） |
| `set_gradient_fill` | ノードの塗りを線形、円形、角度、またはダイヤモンドグラデーションに置き換えます |
| `set_image_fill` | ファイルパス、URL、または base64 データからノードを画像で塗りつぶします（`FILL`, `FIT`, `CROP`, `TILE`） |
| `set_corner_radius` | ノードのすべての角、または選択した角の角丸半径を設定します |
| `set_effects` | ノードのエフェクトをドロップシャドウ、インナーシャドウ、レイヤーブラー、背景ブラー、または Liquid Glass に置き換えます |
| `set_node_properties` | ノードの不透明度、表示状態、回転、ブレンドモード、クリッピング、ロック、線の配置、破線、または角のスムージングを設定します |

### 🗂️ レイアウトと整理

| ツール | 機能 |
|------|--------------|
| `move_node` | 親要素に対する相対位置としてノードの位置を設定します |
| `resize_node` | ノードのサイズを変更します |
| `set_parent` | ノードを別の親（セクション、フレーム、グループ）に移動します。`x` と `y` が指定されない限り、キャンバス上の位置を維持します |
| `clone_node` | 同じ親の中の兄弟要素の最前面にノードを複製します |
| `rename_node` | ノードの名前を変更します |
| `group_nodes` / `ungroup_node` | ノードをグループ化するか、子要素を維持したままグループやフレームを解除します |
| `boolean_operation` | 結合（union）、型抜き（subtract）、交差（intersect）、中マド（exclude）でシェイプを複合します |
| `delete_node` / `delete_multiple_nodes` | 1 つまたは複数のノードを削除します |

### 🧩 コンポーネント、スタイル、バリアブル

| ツール | 機能 |
|------|--------------|
| `get_components_by_page` | 各ページのコンポーネントセットとセット外のコンポーネントを、説明とドキュメントリンクとともに取得します（バリアントは独自の説明やリンクを持つ場合のみ） |
| `get_local_components` | すべてのローカルコンポーネント（ID、名前、キー）を取得します |
| `set_documentation_links` | コンポーネント、コンポーネントセット、バリアント、スタイルのドキュメントリンクを一括で設定またはクリアし、項目ごとの結果を返します |
| `create_component_instance` | ID によってローカルコンポーネントのインスタンスを、またはキーによって公開済みコンポーネントのインスタンスを作成します |
| `get_instance_properties` / `set_instance_properties` | インスタンスのバリアント、およびブーリアン、テキスト、インスタンス切り替えプロパティと、それぞれの許可されたすべての値を取得・設定します |
| `get_instance_overrides` | インスタンスのオーバーライドを取得します |
| `set_instance_overrides` | ソースインスタンスのオーバーライドをターゲットインスタンスにコピーし、それぞれをソースのメインコンポーネントに切り替えます |
| `detach_instance` | インスタンス（およびそれが含まれる親インスタンス）を通常のフレームにデタッチします |
| `create_component_from_node` | ノードをコンポーネントに変換します |
| `get_styles` | ドキュメントのローカルのカラー、テキスト、エフェクト、グリッドスタイルを取得します |
| `apply_style` | ローカルの塗り、線、テキスト、またはエフェクトスタイルを適用します |
| `get_variables` | コレクションごとのローカルバリアブルと、すべてのモードにおけるそれぞれの値を取得します |
| `bind_color_variable` | ID または名前によって、塗りや線のカラーをローカルのカラーバリアブルにバインドします |

### 📝 注釈（アノテーション）

| ツール | 機能 |
|------|--------------|
| `get_annotations` | ノードとその子孫にある注釈を取得します |
| `set_annotation` | ノードの注釈を Markdown で設定し、既存のものを置き換えます |
| `set_multiple_annotations` | 複数のノードに注釈を設定します。各注釈はそのノードの既存の注釈を置き換えます |
| `scan_nodes_by_types` | 指定されたタイプに一致するノードの子孫を、バウンディングボックスとともに検索します |

### 🔀 プロトタイピングと接続

| ツール | 機能 |
|------|--------------|
| `get_reactions` | ノードのプロトタイプリアクション（インタラクション）を取得します |
| `set_default_connector` | `create_connections` がコピーして使用するコネクターを選択します |
| `create_connections` | デフォルトコネクターのコピーを使ってノードのペアを接続します（それぞれにオプションのテキストを設定可能） |

### 🖼️ エクスポート

| ツール | 機能 |
|------|--------------|
| `export_node_as_image` | ノードをエクスポート（PNG、JPG、SVG、PDF）し、会話内に画像を返します |
| `export_node_to_file` | 会話内に画像を含めず、ノードまたはスライスをディスク上のファイルにエクスポートします |

### 🔌 接続

| ツール | 機能 |
|------|--------------|
| `join_channel` | ファイルのリンクまたは名前によって作業対象のファイルを選択し、そのプラグインが接続するまで最大 10 秒間待機します |

### 💡 プロンプト

| プロンプト | エージェントへのガイド内容 |
|--------|--------------------------|
| `design_strategy` | Figma デザインの操作方法 |
| `read_design_strategy` | Figma デザインの読み取り方法 |
| `text_replacement_strategy` | デザイン全体のテキスト置換 |
| `annotation_conversion_strategy` | レイヤーとして描かれた注釈から Figma ネイティブの注釈への変換 |
| `swap_overrides_instances` | インスタンス間でのオーバーライドのコピー |
| `reaction_to_connector_strategy` | `get_reactions` と `create_connections` を使った、プロトタイプリアクションのコネクター線としての描画 |

## 🏗️ Architecture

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

### 🔌 セッションから Figma への接続の仕組み

- エージェントのセッションごとに 1 つ起動する各 MCP サーバーは、3155 から 3164 までの最初の空きポートで待ち受けます。
- プラグインは応答するすべてのサーバーに接続し、ファイルのキー（ファイルの URL の `/design/` の後ろにある ID）を伝えます。後から起動したセッションを見つけるため、接続済みのサーバーに対して 2 秒ごとにどのポートにサーバーが存在するかを問い合わせます。
- `join_channel` でファイルを選択します。セッションのコマンドはそのファイルのプラグインにのみ送信され、応答もそのセッションにのみ返されます。
- コマンドは応答を 30 秒間待ち、進捗の更新があるたびにさらに 60 秒間待機します。時間のかかるコマンドはチャンク単位で処理を進めて進捗を報告するため、Figma のウィンドウがフリーズしません。

### 📊 利用状況アナリティクス

プラグインは Measurement Protocol を介して、プロジェクトの Google Analytics 4 プロパティに匿名の利用状況イベントを送信します：起動時の `plugin_open`、セッション接続時の `channel_join`、およびコマンドごとの `command_executed`（コマンド名、成否、所要時間、エラーメッセージを含む）。ファイルのコンテンツは一切送信されません。Measurement ID と API シークレットは `src/plugin-ui/analytics.ts` の先頭にあります。このシークレットはイベントの送信のみを許可するもので、プロパティの読み取りや変更はできません。

MCP サーバーも同じプロパティに独自のイベントを送ります。起動時の `server_start` と、呼び出しごとの `tool_call` です。`tool_call` にはツール名、成功したかどうか、かかった時間、回答のサイズ、例外で失敗した場合はエラーのクラス（メッセージは送りません）が入ります。各イベントには、サーバーのバージョン、MCP クライアントの名前とバージョン、OS、CPU アーキテクチャ、Node.js のバージョンが付きます。`~/.config/openfigma-mcp/install-id`（`$XDG_CONFIG_HOME` があればその下）に保存するランダムなインストール ID で、繰り返し使うインストールを見分けます。呼び出しの引数と回答は送らず、Google Analytics は IP アドレスを記録しません。サーバーのイベントを止めるには、サーバーの環境（MCP 設定の `env`）で `DO_NOT_TRACK=1` か `OPENFIGMA_MCP_TELEMETRY=0` を設定してください。Google によるデータの使い方: [google.com/policies/privacy/partners](https://www.google.com/policies/privacy/partners/)

## 🧪 Development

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

`check-design-system.ts` を実行するには、Apple の iOS and iPadOS 27 キットのコピー内でプラグインが動作している必要があります。作業用フレーム内で処理を行い、変更したリンクはすべて元に戻します。

Figma は `src/plugin/code.js` をそのまま、`ui.html` は `bun run build:plugin` が `src/plugin-ui/` からビルドしたものを実行し、実行中にどちらかが保存されるとプラグインをリロードします。サーバーを変更した後は、MCP クライアント側で再接続してください（Claude Code の場合は `/mcp`）。

## 🙏 Credits

OpenFigma MCP は、[Grab](https://github.com/grab) から公開された [sonnylazuardi](https://github.com/sonnylazuardi) 氏による [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) をベースにしており、プラグイン、ツール、プロンプトはそこから派生しています。[dusskapark](https://github.com/dusskapark) 氏はテキストの一括置換（[デモ](https://www.youtube.com/watch?v=j05gGT3xfCs)）およびインスタンスのオーバーライド伝播（[デモ](https://youtu.be/uvuT8LByroI)）に貢献しました。

## 🤝 Contributing

コントリビューションを歓迎します：

1. リポジトリを**フォーク**する
2. フィーチャーブランチを**作成**する：`git checkout -b feature/amazing-feature`
3. 変更を**コミット**する：`git commit -m 'Add amazing feature'`
4. ブランチに**プッシュ**する：`git push origin feature/amazing-feature`
5. Pull Request を**開く**

## 📄 License

元のプロジェクトと同様、MIT License です。[LICENSE](LICENSE) を参照してください。

## ⚠️ Disclaimer

このプロジェクトは Figma, Inc. と提携しておらず、同社の承認を受けたものでもありません。
