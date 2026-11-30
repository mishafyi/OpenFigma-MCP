<div align="center">

[English](README.md) · **日本語** · [한국어](README-ko.md) · [简体中文](README-zh-CN.md)

# OpenFigma MCP

### Claude Code、Cursor、または任意の MCP エージェントから Figma ファイルを読み書き。

**Figma のデザインからアプリを構築していますか？エージェント自身にファイルを読み取らせ、一緒に編集しましょう。**

[![MCP tools](https://img.shields.io/badge/MCP-66_tools-5c4ee5?style=flat-square)](#️-利用可能なツール)
[![Bun](https://img.shields.io/badge/runtime-Bun-000000?style=flat-square&logo=bun&logoColor=white)](https://bun.sh)
[![Figma plugin](https://img.shields.io/badge/Figma-desktop_plugin-a259ff?style=flat-square&logo=figma&logoColor=white)](#-クイックスタート)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

[クイックスタート](#-クイックスタート) · [新機能](#-新機能) · [インストール](#-インストール) · [使用例](#-使用例) · [ツール](#️-利用可能なツール) · [アーキテクチャ](#️-アーキテクチャ) · [開発](#-開発)

<code>git clone https://github.com/mishafyi/OpenFigma-MCP.git</code>

<br />

<img src="assets/banner.png" alt="OpenFigma MCP: Figma ファイルの読み書き、中継サーバー不要のファイル単位セッション、デザインシステムガイド内蔵" width="1200" />

</div>

---

AI エージェントが Figma や FigJam ファイルを読み書きできるようにする MCP サーバーと Figma プラグインです。ページ、レイヤーとその構成要素、コンポーネントとそのプロパティ、スタイルとバリアブル、テキスト、オートレイアウト、注釈、プロトタイプのリアクション、画像としてのエクスポートに対応しています。プラグインは Figma デスクトップアプリで動作します。

OpenFigma MCP は、[sonnylazuardi](https://github.com/sonnylazuardi) 氏による [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) のフォークであり、中継サーバー（リレー）の起動が不要、ファイルごとのセッション、22 個の追加ツール、デザインシステムガイドを備えています。

## 🚀 クイックスタート

OpenFigma はリポジトリをクローンし、[Bun](https://bun.sh) を使って実行します：

```bash
git clone https://github.com/mishafyi/OpenFigma-MCP.git
cd OpenFigma-MCP
bun install
```

### Claude Code

```bash
claude mcp add OpenFigma-MCP -- bun "$PWD/src/server/server.ts"
```

その他のクライアント：[インストール](#-インストール)。

### Figma

1. Figma デスクトップアプリで **Plugins → Development → Import plugin from manifest…** を選択し、クローンしたリポジトリ内の `src/plugin/manifest.json` を選びます。
2. ファイルを開き、**Plugins → Development → OpenFigma MCP** を実行します。ウィンドウに接続中のセッション一覧が表示されます。

Figma はプラグインを手動で実行したときにのみ起動します。ファイルを再度開いた場合は、もう一度実行してください。

### エージェントに指示する

```text
Join Figma file <file key> and list the components on its Buttons page.
```

ファイルキーは、ファイルの URL の `/design/` の後ろにある ID です。

## 🆕 新機能

OpenFigma MCP は、Talk to Figma MCP の全 44 ツールを維持しつつ、セッションが Figma に接続する仕組みを変更し、22 のツールとデザインシステムガイドを追加しました。また、タイムアウトするコマンド、エラーを返さずに失敗するコマンド、不要なレイヤーを残してしまうコマンドを修正しています。

### 🔌 中継サーバー不要、ファイルごとのセッション

Talk to Figma MCP では、WebSocket リレーを手動で起動し（`bun socket`）、プラグインからセッションへチャンネル名をコピーする必要がありました。OpenFigma では、各 MCP サーバー自身が 3155 から 3164 の最初の空きポートでプラグインを待ち受け、プラグインがすべてのセッションに自動で接続します。セッションは `join_channel` とファイルキーを使って対象のファイルを選択します。コマンドはそのファイルにのみ送信され、応答はそのセッションにのみ返されるため、複数のセッションで複数のファイルを同時に操作できます。

後から起動したセッションは、すでに接続されているサーバー（サーバーが存在するポートの一覧を保持）を通じて検出されます。そのため、プラグインが空きポートへの接続を繰り返し試行することがなく、Figma のコンソールに失敗した接続エラーが表示されません。

### 🎨 デザインシステムの認識

- ノード情報には、レイヤーの構成要素が含まれます。インスタンスのメインコンポーネント、コンポーネントセット、プロパティ値、説明、ドキュメントリンク、スタイル名、範囲ごとのテキストスタイル、名前でバインドされたバリアブル、Figma のデフォルト値を省いたオートレイアウト、およびオートレイアウト未設定のフレームにおける Figma の推測オートレイアウト（inferred auto layout）などです。
- `get_components_by_page` は各ページのコンポーネントセットと単体コンポーネントを説明やドキュメントリンクとともに一覧表示し、`set_documentation_links` はリンクを一括で設定または消去します。
- `kits/` にはデザインシステムキットごとのガイドが格納されており、サーバーのインストラクションがすべてのセッションからこれを参照させます。`kits/ios-ipados-27.md` は Apple の iOS および iPadOS 27 キットを SwiftUI に変換する方法を解説しており、各キット要素は [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP) が読み取る Apple の Human Interface Guidelines の該当ページにリンクしています。

### 🧰 22 個の追加ツール

| 領域 | ツール |
|------|-------|
| ページ | `create_page`, `set_current_page` |
| シェイプとベクター | `create_ellipse`, `create_svg`, `create_slice`, `boolean_operation`, `group_nodes`, `ungroup_node` |
| スタイリング | `set_gradient_fill`, `set_effects`（Liquid Glass を含む）, `set_node_properties`, `set_text_style`, `apply_style`, `bind_color_variable`, `get_variables` |
| コンポーネント | `get_components_by_page`, `set_documentation_links`, `get_instance_properties`, `set_instance_properties`, `detach_instance`, `create_component_from_node` |
| エクスポート | `export_node_to_file` |

### 🛠️ 修正点

- Figma が背面に隠れている状態でも長時間のコマンドが完了します。Chromium は非表示のウィンドウではタイマーを 1 分に 1 回しか実行しないため、プラグインはタイマーの代わりにメッセージの往復を利用して一時停止します。タイムアウトしていた 47 ページのコンポーネント一覧取得が 214 ミリ秒で完了します。
- `get_reactions`、`scan_nodes_by_types`、`delete_multiple_nodes`、`create_connections` の進捗状況がセッションに届くため、長時間の処理でも 30 秒でタイムアウトしません。
- 読み込めないフォントなどのエラーは、Figma 自身のメッセージおよびツールエラーとして返されるため、エージェントは何が失敗したかを把握できます。
- 作成系ツールが失敗した場合（フォントを読み込めないときの空のテキストレイヤーなど）、後にゴミを残しません。
- アルファ値が 0 のカラーは透明のまま維持されます。

## ✨ 特徴

- 📄 **デザインの読み取り**: ドキュメント、ページ、選択範囲、任意のノードとその構成要素
- 🧩 **コンポーネント**: インスタンス、バリアントとプロパティ、インスタンス間でのオーバーライドのコピー、ドキュメントリンク
- ✏️ **作成**: フレーム、セクション、シェイプ、インストール済みフォントでのテキスト、ベクターとしての SVG、スライス、ページ
- 🎨 **スタイル**: 単色およびグラデーションの塗り、画像、線（ストローク）、角丸の半径、Liquid Glass を含むエフェクト、ローカルスタイル、カラーバリアブル
- 📐 **オートレイアウト**: 方向と折り返し、パディング、配置、サイズ設定、間隔
- 🔤 **テキスト**: フレーム内のテキストの一覧取得、一括置換、スタイルの再設定（インスタンス内部にも対応）
- 📝 **注釈**: Figma ネイティブの注釈（アノテーション）の一括読み書き
- 🔀 **プロトタイプ**: リアクションの読み取りとコネクター線としての描画
- 🖼️ **エクスポート**: PNG、JPG、SVG、または PDF を会話内またはファイルへ出力
- 📚 **デザインシステムガイド**: キットごとに用意され、すべてのセッションのインストラクションで指定

## 📦 インストール

各クライアントはクローンしたリポジトリから Bun を使って `src/server/server.ts` を実行します。`/path/to/OpenFigma-MCP` をクローン先のパスに置き換えてください。

<details>
<summary><strong>📱 Claude Code</strong></summary>

```bash
claude mcp add OpenFigma-MCP -- bun /path/to/OpenFigma-MCP/src/server/server.ts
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
      "command": "bun",
      "args": ["/path/to/OpenFigma-MCP/src/server/server.ts"]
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
      "command": "bun",
      "args": ["/path/to/OpenFigma-MCP/src/server/server.ts"]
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
      "command": "bun",
      "args": ["/path/to/OpenFigma-MCP/src/server/server.ts"]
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
      "command": "bun",
      "args": ["/path/to/OpenFigma-MCP/src/server/server.ts"],
      "env": {}
    }
  }
}
```

[📖 Zed MCP ドキュメント](https://zed.dev/docs/ai/mcp)

</details>

## 💬 使用例

### 📄 読み取り
```
"選択中のフレームについて、レイアウト、スタイル、コンポーネントを説明して"
"各ページのコンポーネントをドキュメントリンクと一緒に一覧表示して"
"このファイルではライトモードとダークモードでどのカラーバリアブルが定義されている？"
```

### ✏️ 作成と編集
```
"Home という名前で 390×844 のフレームを作成し、縦方向のオートレイアウトと 16 px のパディングを設定して"
"選択中のフレームの中にこの SVG アイコンを描画して"
"カードにドロップシャドウと 12 px の角丸をつけて"
```

### 🧩 コンポーネント
```
"このページにあるすべてのボタンを Secondary バリアントに切り替えて"
"選択中のカードのオーバーライドを他のカードにコピーして"
"Toggles ページの各コンポーネントをそれぞれのガイドラインページにリンクさせて"
```

### 🔤 テキストと注釈
```
"この画面のプレースホルダーテキストを実際の文言に置き換えて"
"この画面の横にある番号付きのメモを Figma の注釈に変換して"
```

### 🔀 プロトタイプとエクスポート
```
"このページのプロトタイプフローをコネクター線として描画して"
"選択中のフレームを 2x の PNG としてエクスポートして"
```

## 🛠️ 利用可能なツール

### 📄 ドキュメントと選択範囲

| ツール | 機能 |
|------|--------------|
| `get_document_info` | ドキュメントの全ページ、および現在のページのトップレベルノードを取得します |
| `set_current_page` | ID または名前で Figma のページを切り替え、そのトップレベルノードを取得します |
| `get_selection` | 選択中のノード（ID、名前、タイプ、表示状態）を取得します |
| `read_my_design` | 選択中の各ノードの詳細を `get_node_info` と同じ形式で取得します |
| `get_node_info` | ノードとそのサブツリーを Figma の REST JSON 形式（簡略化済み）で取得し、構成要素も含めます：`component`（インスタンスのメインコンポーネント、コンポーネントセット、プロパティ値、説明、ドキュメントリンク）、`styles`、範囲ごとの `textStyles`、名前付きの `variables`、Figma のデフォルト値を省いた `layout` と `inferredLayout`。非表示レイヤーには `visible: false` が付きます |
| `get_nodes_info` | 複数のノードに対して `get_node_info` を実行します。見つからない ID は除外されます |
| `set_focus` | ノードを選択し、ビューポートをそこまでスクロールします |
| `set_selections` | 複数のノードを選択し、ビューポートをそこまでスクロールします |

### ✏️ 要素の作成

| ツール | 機能 |
|------|--------------|
| `create_frame` | フレームを作成します（任意で塗り、線、オートレイアウトを設定可能） |
| `create_rectangle` | 長方形を作成します |
| `create_ellipse` | 楕円、円、リング（塗りなしの線）、または円弧を作成します |
| `create_text` | インストール済みの任意のフォント（`fontFamily`、`fontStyle`。未設定時は Inter）でテキストノードを作成します。配置、固定幅、行の高さ、文字間隔を設定可能です |
| `create_svg` | Figma の SVG インポートと同様に、SVG マークアップからベクターレイヤー（線、矢印、パス、アイコン）を作成します |
| `create_section` | キャンバス上の関連コンテンツをグループ化するセクションを作成します |
| `create_slice` | `export_node_to_file` 用に、下にある要素を囲むエクスポート領域（スライス）を作成します |
| `create_page` | ページを作成します（Starter プランのファイルは 3 ページまでに制限されています） |

### 🔤 テキスト

| ツール | 機能 |
|------|--------------|
| `scan_text_nodes` | ノード内のテキストノード（テキスト、フォント、位置、サイズ、レイヤーパス）をスキャンします |
| `set_text_content` | テキストノードのテキストを置き換えます |
| `set_multiple_text_contents` | 複数のテキストノードのテキストを 5 個ずつ一括設定します |
| `set_text_style` | テキストノードのフォント、サイズ、配置、行の高さ、文字間隔、サイズ設定を変更します（インスタンス内部にも対応） |

### 📐 オートレイアウトと間隔

| ツール | 機能 |
|------|--------------|
| `set_layout_mode` | フレームのオートレイアウトの方向（`NONE`、`HORIZONTAL`、`VERTICAL`）と折り返しを設定します |
| `set_padding` | オートレイアウトフレームのパディングを設定します |
| `set_axis_align` | オートレイアウトフレームの主軸および交差軸の配置を設定します |
| `set_layout_sizing` | オートレイアウトフレームの水平および垂直サイズ設定（`FIXED`、`HUG`、`FILL`）を設定します |
| `set_item_spacing` | オートレイアウトフレームの子要素間の間隔、および折り返された行間の間隔を設定します |

### 🎨 スタイリング

| ツール | 機能 |
|------|--------------|
| `set_fill_color` | ノードの塗りを 1 つの単色（RGBA、0–1）に置き換えます |
| `set_stroke_color` | ノードの線を 1 つの単色に置き換え、太さを設定します（未設定時は 1） |
| `set_gradient_fill` | ノードの塗りを線形、放射状、角度、またはダイヤモンドグラデーションに置き換えます |
| `set_image_fill` | ファイルパス、URL、または base64 データからの画像でノードを塗りつぶします（`FILL`、`FIT`、`CROP`、`TILE`） |
| `set_corner_radius` | ノードのすべての角、または選択した角の角丸半径を設定します |
| `set_effects` | ノードのエフェクトをドロップシャドウ、インナーシャドウ、レイヤーブラー、背景ブラー、または Liquid Glass に置き換えます |
| `set_node_properties` | ノードの不透明度、表示状態、回転、ブレンドモード、クリッピング、ロック、線の配置、破線、または角のスムーズさを設定します |

### 🗂️ レイアウトと整理

| ツール | 機能 |
|------|--------------|
| `move_node` | 親要素に対する相対的なノードの位置を設定します |
| `resize_node` | ノードのサイズを変更します |
| `set_parent` | ノードを別の親（セクション、フレーム、またはグループ）に移動します。`x` と `y` が指定されない限り、キャンバス上の位置を維持します |
| `clone_node` | 同じ親の中の兄弟要素の最前面にノードを複製します |
| `rename_node` | ノードの名前を変更します |
| `group_nodes` / `ungroup_node` | 複数のノードをグループ化するか、子要素を維持したままグループやフレームを解除します |
| `boolean_operation` | 合体（union）、型抜き（subtract）、交差（intersect）、または中マド（exclude）でシェイプを結合します |
| `delete_node` / `delete_multiple_nodes` | 1 つまたは複数のノードを削除します |

### 🧩 コンポーネント、スタイル、バリアブル

| ツール | 機能 |
|------|--------------|
| `get_components_by_page` | 各ページのコンポーネントセットとセット外のコンポーネントを、説明およびドキュメントリンクとともに取得します（バリアントは独自の説明やリンクがある場合のみ含まれます） |
| `get_local_components` | すべてのローカルコンポーネント（ID、名前、キー）を取得します |
| `set_documentation_links` | コンポーネント、コンポーネントセット、バリアント、スタイルのドキュメントリンクを一括で設定または消去し、項目ごとの結果を返します |
| `create_component_instance` | ID でローカルコンポーネントのインスタンスを、またはキーで公開済みコンポーネントのインスタンスを作成します |
| `get_instance_properties` / `set_instance_properties` | インスタンスのバリアント、およびブール値・テキスト・インスタンス切り替えプロパティを、すべての許可された値とともに取得または設定します |
| `get_instance_overrides` | インスタンスのオーバーライドを取得します |
| `set_instance_overrides` | ソースインスタンスのオーバーライドをターゲットインスタンスにコピーし、それぞれをソースのメインコンポーネントに切り替えます |
| `detach_instance` | インスタンス（およびそれが含まれる親インスタンス）を通常のフレームにデタッチします |
| `create_component_from_node` | ノードをコンポーネントに変換します |
| `get_styles` | ドキュメントのローカルのカラー、テキスト、エフェクト、グリッドスタイルを取得します |
| `apply_style` | ローカルの塗り、線、テキスト、またはエフェクトスタイルを適用します |
| `get_variables` | コレクションごとのローカルバリアブルを、すべてのモードでの値とともに取得します |
| `bind_color_variable` | 塗りまたは線のカラーを、ID または名前でローカルのカラーバリアブルにバインドします |

### 📝 注釈

| ツール | 機能 |
|------|--------------|
| `get_annotations` | ノードとその子孫にある注釈を取得します |
| `set_annotation` | ノードの注釈を Markdown で設定し、既存のものを置き換えます |
| `set_multiple_annotations` | 複数のノードに注釈を付けます。各注釈はそのノードの既存の注釈を置き換えます |
| `scan_nodes_by_types` | 指定したタイプに一致するノードの子孫を、バウンディングボックスとともに取得します |

### 🔀 プロトタイピングと接続

| ツール | 機能 |
|------|--------------|
| `get_reactions` | ノードのプロトタイプリアクション（インタラクション）を取得します |
| `set_default_connector` | `create_connections` がコピー元として使用するデフォルトのコネクターを選択します |
| `create_connections` | デフォルトコネクターのコピーを使ってノードのペアを接続します（それぞれに任意のテキストを設定可能） |

### 🖼️ エクスポート

| ツール | 機能 |
|------|--------------|
| `export_node_as_image` | ノードを画像（PNG、JPG、SVG、または PDF）としてエクスポートし、会話内に返します |
| `export_node_to_file` | ノードまたはスライスをディスク上のファイルにエクスポートし、会話内に画像を含めないようにします |

### 🔌 接続

| ツール | 機能 |
|------|--------------|
| `join_channel` | ファイルキーで作業対象のファイルを選択し、そのプラグインが接続するまで最大 10 秒間待機します |

### 💡 プロンプト

| プロンプト | エージェントへのガイド内容 |
|--------|--------------------------|
| `design_strategy` | Figma デザインの操作方法 |
| `read_design_strategy` | Figma デザインの読み取り方法 |
| `text_replacement_strategy` | デザイン全体でのテキストの置換方法 |
| `annotation_conversion_strategy` | レイヤーとして描画された注釈を Figma ネイティブの注釈に変換する方法 |
| `swap_overrides_instances` | インスタンス間でのオーバーライドのコピー方法 |
| `reaction_to_connector_strategy` | `get_reactions` と `create_connections` を使ってプロトタイプのリアクションをコネクター線として描画する方法 |

## 🏗️ アーキテクチャ

```
Agent session ←(stdio)→ MCP server, first free port from 3155–3164 ←(WebSocket)→ Figma plugin, one per open file
```

```
OpenFigma-MCP/
├── src/
│   ├── server/server.ts            # MCP server: tools, prompts and the plugin connections
│   └── plugin/                     # Figma plugin, run as is (not bundled)
│       ├── manifest.json           # The ports it may reach, one by one
│       ├── code.js                 # Runs the commands in the file
│       └── ui.html                 # Connects to the sessions and passes commands and answers
├── kits/                           # A guide per design-system kit
└── scripts/
    ├── check-sessions.ts           # Two servers side by side against a fake plugin
    └── check-design-system.ts      # The design-system tools against a copy of Apple's iOS and iPadOS 27 kit
```

### 🔌 セッションが Figma に到達する仕組み

- エージェントのセッションごとに 1 つ起動する各 MCP サーバーは、3155 から 3164 の最初の空きポートで待ち受けます。
- プラグインは応答するすべてのサーバーに接続し、ファイルのキー（ファイルの URL の `/design/` の後ろにある ID）を伝えます。後から起動したセッションを見つけるため、接続済みのサーバーに対してどのポートにサーバーが存在するかを 2 秒ごとに問い合わせます。
- `join_channel` でファイルを選択します。セッションのコマンドはそのファイルのプラグインにのみ送信され、応答はそのセッションにのみ返されます。
- コマンドは応答を 30 秒間待ち、進捗の更新があるたびにさらに 60 秒間待機します。長時間のコマンドはチャンクに分けて処理し進捗を報告するため、Figma のウィンドウは応答可能な状態を保ちます。

### 📊 利用状況アナリティクス

プラグインは Measurement Protocol を介して、匿名の利用状況イベントをプロジェクトの Google Analytics 4 プロパティに送信します。送信されるのは `plugin_open`、セッション接続時の `channel_join`、およびコマンドごとの `command_executed`（コマンド名、成否、所要時間、エラーメッセージを含む）です。ファイルの内容は一切送信されません。Measurement ID と API シークレットは `src/plugin/ui.html` のアナリティクスブロックの先頭に記載されています。このシークレットはイベントの送信のみを許可するもので、プロパティの読み取りや変更はできません。

## 🧪 開発

```bash
bun install
bunx tsc --noEmit                                         # types
bun scripts/check-sessions.ts                             # two sessions against a fake plugin
bun scripts/check-design-system.ts <file key> [check …]   # the design-system tools in a real file
```

`check-design-system.ts` を実行するには、Apple の iOS および iPadOS 27 キットのコピー内でプラグインが動作している必要があります。スクリプトは一時的なフレーム内で作業を行い、変更したすべてのリンクを元の状態に戻します。

Figma は `src/plugin/code.js` と `ui.html` をそのまま実行し、プラグインの実行中にどちらかが保存されるとプラグインをリロードします。サーバー側を変更した場合は、MCP クライアントで再接続してください（Claude Code の場合は `/mcp`）。

## 🙏 クレジット

OpenFigma MCP は、[Grab](https://github.com/grab) から公開された [sonnylazuardi](https://github.com/sonnylazuardi) 氏による [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) をベースに構築されており、プラグイン、ツール、プロンプトはそこから派生しています。[dusskapark](https://github.com/dusskapark) 氏はテキストの一括置換機能（[デモ](https://www.youtube.com/watch?v=j05gGT3xfCs)）とインスタンスのオーバーライド伝播機能（[デモ](https://youtu.be/uvuT8LByroI)）に貢献しました。

## 🤝 コントリビューション

コントリビューションを歓迎します：

1. リポジトリを**フォーク**する
2. フィーチャーブランチを**作成**する：`git checkout -b feature/amazing-feature`
3. 変更を**コミット**する：`git commit -m 'Add amazing feature'`
4. ブランチに**プッシュ**する：`git push origin feature/amazing-feature`
5. Pull Request を**開く**

## 📄 ライセンス

元のプロジェクトと同様、MIT License です。[LICENSE](LICENSE) を参照してください。

## ⚠️ 免責事項

このプロジェクトは Figma, Inc. と提携しておらず、同社から承認を受けたものでもありません。
