<div align="center">

[English](README.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · **简体中文**

# OpenFigma MCP

### 让 Claude Code、Cursor 或任意 AI 智能体读取并编辑你的 Figma 设计。

**正在根据 Figma 设计开发应用？让智能体直接读取源文件，并与你一同编辑。**

[![npm version](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![MCP tools](https://img.shields.io/badge/MCP-68_tools-5c4ee5?style=flat-square)](#️-可用工具)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-0d1117?style=flat-square)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.mishafyi/openfigma-mcp)
[![skills.sh](https://skills.sh/b/mishafyi/openfigma-mcp?style=flat-square)](https://skills.sh/mishafyi/openfigma-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-0d1117?style=flat-square)](https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP)
[![Figma plugin](https://img.shields.io/badge/Figma-desktop_plugin-a259ff?style=flat-square&logo=figma&logoColor=white)](#-快速开始)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

[快速开始](#-快速开始) · [更新内容](#-更新内容) · [安装](#-安装) · [使用示例](#-使用示例) · [可用工具](#️-可用工具) · [架构](#️-架构) · [开发](#-开发)

<code>npx -y @mishafyi/openfigma-mcp</code>

<br />

<img src="assets/banner.png" alt="OpenFigma MCP：读取并编辑 Figma 文件，单文件独立会话无需中继，内置设计系统指南" width="1200" />

</div>

---

让你的智能体根据画框编写页面代码、列出页面上的组件，或替换画框中的文本：它通过 Figma 桌面应用中的插件直接读取 Figma 文件并与你一同编辑。同时支持 Figma 和 FigJam 文件，涵盖图层、组件及其属性、样式与变量、文本、自动布局、批注、原型交互以及导出为图片。

OpenFigma MCP 是由 [sonnylazuardi](https://github.com/sonnylazuardi) 开发的 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) 的分支版本，无需运行中继服务，支持单文件独立会话，新增 24 个工具并内置设计系统指南。

## 🚀 快速开始

### Claude Code

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

其他客户端请参见：[安装](#-安装)。

### Figma

```bash
npx -y @mishafyi/openfigma-mcp plugin
```

这会将插件保存到你主目录下的 `OpenFigma plugin` 文件夹中。再次运行即可更新插件。

1. 在 Figma 桌面应用中打开一个文件，依次点击 **Plugins → Development → Import plugin from manifest…**，并选择该文件夹中的 `manifest.json`。
2. 运行 **Plugins → Development → OpenFigma MCP**。插件窗口会列出当前已连接的会话。

Figma 仅在手动运行时才会启动插件：重新打开文件后需要再次运行。在 Mac 上，只要 macOS 允许智能体所在的应用程序点击 Figma 菜单（系统设置 › 隐私与安全性 › 辅助功能），你的智能体就可以通过 `open_file` 自动完成这一操作。

### Cursor · VS Code

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=OpenFigma-MCP&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtaXNoYWZ5aS9vcGVuZmlnbWEtbWNwIl19)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-VS_Code?style=flat-square&label=Install%20Server&color=0098FF)](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522OpenFigma-MCP%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540mishafyi%252Fopenfigma-mcp%2522%255D%257D)

### 向你的智能体提问

```text
List the components on the Buttons page of https://www.figma.com/design/…
```

粘贴正在运行插件的文件链接；直接使用文件名也可以。

## 🆕 更新内容

OpenFigma MCP 保留了 Talk to Figma MCP 的全部 44 个工具，重构了会话连接 Figma 的方式，新增 24 个工具与设计系统指南，并修复了命令超时、静默失败以及残留图层等问题。

### 🔌 无需中继，单文件独立会话

Talk to Figma MCP 需要手动启动 WebSocket 中继（`bun socket`），并将频道名从插件复制到会话中。在 OpenFigma 中，每个 MCP 服务器都会自行在 3155 到 3164 之间的首个空闲端口监听插件，插件会自动连接至所有会话。会话通过 `join_channel` 传入文件链接来选定目标文件：命令只会发往该文件，结果也只会返回给该会话，因此多个会话可以同时操作多个文件。

后续启动的会话会通过已连接的会话来发现——已连接的会话会列出当前存在服务器的端口，从而避免插件反复探测空端口，让 Figma 控制台不再充斥连接失败的报错。

### 🎨 感知设计系统

- 节点信息会说明图层的构成：实例的主组件、组件集、属性值、描述与文档链接；样式名称；按文本范围划分的文本样式；按名称展示的绑定变量；去除 Figma 默认值后的自动布局，以及针对未启用自动布局画框的 Figma 推断自动布局。
- `get_components_by_page` 列出每个页面的组件集与独立组件及其描述和文档链接；`set_documentation_links` 支持批量设置或清除链接。
- `kits/` 目录为每个设计系统套件提供一份指南，服务器指令会引导每个会话查阅。`kits/ios-ipados-27.md` 说明了如何将 Apple 的 iOS 与 iPadOS 27 套件转换为 SwiftUI；每个套件元素均链接至 Apple Human Interface Guidelines 对应页面，可由 [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP) 读取。

### 🧰 新增 24 个工具

| 领域 | 工具 |
|------|------|
| 页面 | `create_page`, `set_current_page` |
| 形状与矢量 | `create_ellipse`, `create_svg`, `create_slice`, `boolean_operation`, `group_nodes`, `ungroup_node` |
| 样式 | `set_gradient_fill`, `set_effects`（支持 Liquid Glass）, `set_node_properties`, `set_text_style`, `apply_style`, `bind_color_variable`, `get_variables` |
| 组件 | `get_components_by_page`, `set_documentation_links`, `get_instance_properties`, `set_instance_properties`, `detach_instance`, `create_component_from_node` |
| 导出 | `export_node_to_file` |
| 完整界面 | `run_script` |
| 连接 | `open_file`（macOS） |

### 🛠️ 问题修复

- Figma 窗口处于隐藏状态时，耗时较长的命令也能正常完成：插件通过消息往返而非定时器来让出执行权（Chromium 在隐藏窗口中每分钟仅触发一次定时器）。原本会超时的 47 页组件列表查询现在只需 214 ms。
- `get_reactions`、`scan_nodes_by_types`、`delete_multiple_nodes` 和 `create_connections` 的进度更新会实时传回会话，因此长时间运行不会在 30 秒时超时。
- 错误会原样返回 Figma 自身的错误信息（例如无法加载字体），并作为工具错误上报，让智能体清楚地知道失败原因。
- 创建类工具执行失败时不会留下残留节点（例如字体加载失败时不会留下空文本图层）。
- Alpha 为 0 的颜色会正确保持透明。

## ✨ 核心功能

- 📄 **读取设计**：读取文档、页面、当前选中内容以及任意节点的详细构成
- 🧩 **组件**：处理实例、变体与属性，在实例间复制覆盖项，管理文档链接
- ✏️ **创建**：创建画框、分区、形状、任意已安装字体的文本、矢量 SVG、切片与页面
- 🎨 **样式**：设置纯色与渐变填充、图片、描边、圆角半径、含 Liquid Glass 的效果、本地样式与颜色变量
- 📐 **自动布局**：控制方向与换行、内边距、对齐方式、尺寸模式与间距
- 🔤 **文本**：列出画框内的文本，支持批量替换和重设样式，实例内部同样适用
- 📝 **批注**：支持批量读取和写入 Figma 原生批注
- 🔀 **原型**：读取原型交互并将其绘制为连接线
- 🖼️ **导出**：导出为 PNG、JPG、SVG 或 PDF，可直接返回到对话中或保存到文件
- 📚 **设计系统指南**：每个套件对应一份指南，并在每个会话的指令中列出

## 📦 安装

各客户端均通过 `npx` 直接从 npm 运行服务器，需要 Node.js 18 或更高版本。

<details>
<summary><strong>📱 Claude Code</strong></summary>

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

Claude Code 的服务器名称仅允许字母、数字、连字符和下划线，因此命名为 `OpenFigma-MCP`。

[📖 Claude Code MCP 文档](https://docs.anthropic.com/en/docs/claude-code/mcp)

</details>

<details>
<summary><strong>🖥️ Claude Desktop</strong></summary>

添加到 `~/Library/Application Support/Claude/claude_desktop_config.json`（macOS）或
`%APPDATA%\Claude\claude_desktop_config.json`（Windows）：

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

添加到 `~/.cursor/mcp.json`：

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

[📖 Cursor MCP 文档](https://docs.cursor.com/context/mcp)

</details>

<details>
<summary><strong>🔷 VS Code</strong></summary>

添加到工作区根目录下的 `.mcp.json`（VS Code 的便携格式）：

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

[📖 VS Code MCP 文档](https://code.visualstudio.com/docs/copilot/chat/mcp-servers)

</details>

<details>
<summary><strong>⚡ Zed</strong></summary>

添加到 Zed 的 `settings.json`：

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

[📖 Zed MCP 文档](https://zed.dev/docs/ai/mcp)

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

## 💬 使用示例

### 📄 读取设计
```
"描述选中的画框：它的布局、样式和组件"
"列出每个页面上的组件及其文档链接"
"这个文件在浅色和深色模式下定义了哪些颜色变量？"
```

### ✏️ 创建与编辑
```
"创建一个 390×844、名为 Home 的画框，使用垂直自动布局和 16 px 内边距"
"在选中的画框内绘制这个 SVG 图标"
"给卡片添加投影和 12 px 的圆角半径"
```

### 🧩 组件
```
"将此页面上的所有按钮切换为 Secondary 变体"
"将选中卡片的覆盖项复制到其他卡片上"
"将 Toggles 页面上的每个组件链接到其规范页面"
```

### 🔤 文本与批注
```
"将这个界面上的占位文本替换为真实文案"
"将这个界面旁边的编号说明转换为 Figma 批注"
```

### 🔀 原型与导出
```
"将此页面的原型流程绘制为连接线"
"将选中的画框以 2 倍图导出为 PNG"
```

## 🛠️ 可用工具

### 📄 文档与选区

| 工具 | 功能说明 |
|------|----------|
| `get_document_info` | 获取文档的所有页面以及当前页面的顶层节点 |
| `set_current_page` | 按 ID 或名称切换 Figma 当前页面，并获取其顶层节点 |
| `get_selection` | 获取当前选中的节点：ID、名称、类型与可见性 |
| `read_my_design` | 获取每个选中节点的详细信息，格式与 `get_node_info` 相同 |
| `get_node_info` | 以精简版 Figma REST JSON 格式返回节点及其子树，并包含其构成信息：`component`（实例的主组件、组件集、属性值、描述与文档链接）、`styles`、按范围划分的 `textStyles`、按名称展示的 `variables`、去除 Figma 默认值后的 `layout` 和 `inferredLayout`；隐藏图层会标记 `visible: false` |
| `get_nodes_info` | 批量获取多个节点的 `get_node_info`；未找到的 ID 会被忽略 |
| `set_focus` | 选中指定节点并将视口滚动到该节点 |
| `set_selections` | 选中多个节点并将视口滚动到这些节点 |

### ✏️ 创建元素

| 工具 | 功能说明 |
|------|----------|
| `create_frame` | 创建画框，可选配置填充、描边和自动布局 |
| `create_rectangle` | 创建矩形 |
| `create_ellipse` | 创建椭圆、圆形、圆环（有描边无填充）或圆弧 |
| `create_text` | 使用任意已安装字体创建文本节点（`fontFamily`、`fontStyle`；未指定时默认 Inter），支持对齐、固定宽度、行高和字间距 |
| `create_svg` | 从 SVG 标记创建矢量图层，效果同 Figma 的 SVG 导入：支持线条、箭头、路径和图标 |
| `create_section` | 创建用于在画布上组织相关内容的分区 |
| `create_slice` | 在下方内容之上创建导出区域，供 `export_node_to_file` 使用 |
| `create_page` | 创建页面（Starter 套餐文件最多 3 页） |

### 🔤 文本

| 工具 | 功能说明 |
|------|----------|
| `scan_text_nodes` | 扫描节点内的所有文本节点：文本内容、字体、位置、尺寸与图层路径 |
| `set_text_content` | 替换单个文本节点的文本内容 |
| `set_multiple_text_contents` | 批量设置多个文本节点的文本内容，每次处理 5 个 |
| `set_text_style` | 修改文本节点的字体、字号、对齐、行高、字间距或尺寸模式，同样适用于实例内部 |

### 📐 自动布局与间距

| 工具 | 功能说明 |
|------|----------|
| `set_layout_mode` | 设置画框的自动布局方向（`NONE`、`HORIZONTAL`、`VERTICAL`）及换行方式 |
| `set_padding` | 设置自动布局画框的内边距 |
| `set_axis_align` | 设置自动布局画框的主轴与交叉轴对齐方式 |
| `set_layout_sizing` | 设置自动布局画框的水平与垂直尺寸模式（`FIXED`、`HUG`、`FILL`） |
| `set_item_spacing` | 设置自动布局画框内子项之间的间距，以及换行后的行间距 |

### 🎨 样式

| 工具 | 功能说明 |
|------|----------|
| `set_fill_color` | 将节点的填充替换为单一纯色（RGBA，0–1） |
| `set_stroke_color` | 将节点的描边替换为单一纯色，并设置描边粗细（未指定时默认为 1） |
| `set_gradient_fill` | 将节点的填充替换为线性、径向、角度或菱形渐变 |
| `set_image_fill` | 使用文件路径、URL 或 base64 数据为节点填充图片（`FILL`、`FIT`、`CROP` 或 `TILE`） |
| `set_corner_radius` | 设置节点全部或指定角的圆角半径 |
| `set_effects` | 将节点的效果替换为投影、内阴影、图层模糊、背景模糊或 Liquid Glass |
| `set_node_properties` | 设置节点的不透明度、可见性、旋转角度、混合模式、裁剪、锁定、描边对齐、虚线或圆角平滑度 |

### 🗂️ 布局与组织

| 工具 | 功能说明 |
|------|----------|
| `move_node` | 设置节点相对于父级的位置 |
| `resize_node` | 调整节点尺寸 |
| `set_parent` | 将节点移入另一个父级（分区、画框或编组）；除非指定 `x` 和 `y`，否则保持其在画布上的位置不变 |
| `clone_node` | 在同一父级中复制节点，并置于同级图层顶部 |
| `rename_node` | 重命名节点 |
| `group_nodes` / `ungroup_node` | 将节点编组，或取消编组/画框并保留其子元素 |
| `boolean_operation` | 通过并集、减去顶层、交集或差集合并形状 |
| `delete_node` / `delete_multiple_nodes` | 删除单个或多个节点 |

### 🧩 组件、样式与变量

| 工具 | 功能说明 |
|------|----------|
| `get_components_by_page` | 获取每个页面的组件集及独立组件，含描述和文档链接；变体仅在自身带有描述或链接时列出 |
| `get_local_components` | 获取所有本地组件：ID、名称与 key |
| `set_documentation_links` | 批量设置或清除组件、组件集、变体与样式的文档链接，并返回逐项结果 |
| `create_component_instance` | 按 ID 创建本地组件实例，或按 key 创建已发布组件实例 |
| `get_instance_properties` / `set_instance_properties` | 获取或设置实例的变体以及布尔、文本和实例切换属性，含所有可选值 |
| `get_instance_overrides` | 获取实例的覆盖项 |
| `set_instance_overrides` | 将源实例的覆盖项复制到目标实例，并将各目标切换为源实例的主组件 |
| `detach_instance` | 将实例及其所处的嵌套实例分离为普通画框 |
| `create_component_from_node` | 将节点转换为组件 |
| `get_styles` | 获取文档的本地颜色、文本、效果与网格样式 |
| `apply_style` | 应用本地填充、描边、文本或效果样式 |
| `get_variables` | 按集合获取本地变量，包含每个变量在各个模式下的值 |
| `bind_color_variable` | 按 ID 或名称将填充或描边颜色绑定到本地颜色变量 |

### 📝 批注

| 工具 | 功能说明 |
|------|----------|
| `get_annotations` | 获取节点及其后代节点上的批注 |
| `set_annotation` | 使用 Markdown 设置节点批注，替换该节点原有批注 |
| `set_multiple_annotations` | 批量为多个节点添加批注；每条批注会替换对应节点上的原有批注 |
| `scan_nodes_by_types` | 扫描节点下指定类型的后代节点及其边界框 |

### 🔀 原型与连接

| 工具 | 功能说明 |
|------|----------|
| `get_reactions` | 获取节点的原型交互（interactions） |
| `set_default_connector` | 选择供 `create_connections` 复制使用的默认连接线 |
| `create_connections` | 使用默认连接线的副本连接成对节点，每条连接线支持附加文本 |

### 🖼️ 导出

| 工具 | 功能说明 |
|------|----------|
| `export_node_as_image` | 导出节点（PNG、JPG、SVG 或 PDF）并将图片直接返回到对话中 |
| `export_node_to_file` | 将节点或切片导出到磁盘文件，不在对话中内嵌图片 |

### ⚡ 脚本

| 工具 | 功能说明 |
|------|----------|
| `run_script` | 在单次调用中通过 Figma Plugin API 运行脚本：绘制整个界面、排版最多 50 张本地图片，或仅读取大量图层中所需的字段。脚本失败前已完成的操作会被保留 |

### 🔌 连接

| 工具 | 功能说明 |
|------|----------|
| `join_channel` | 按链接或名称选择要操作的文件，并最多等待 10 秒以待插件连接 |
| `open_file` | macOS：在 Figma 应用中打开文件、启动插件并开始操作 |

### 💡 提示词

| 提示词 | 引导智能体完成 |
|--------|----------------|
| `design_strategy` | 处理 Figma 设计稿的通用策略 |
| `read_design_strategy` | 读取 Figma 设计稿的策略 |
| `text_replacement_strategy` | 在整个设计稿中替换文本 |
| `annotation_conversion_strategy` | 将以图层绘制的批注转换为 Figma 原生批注 |
| `swap_overrides_instances` | 在实例之间复制覆盖项 |
| `reaction_to_connector_strategy` | 使用 `get_reactions` 和 `create_connections` 将原型交互绘制为连接线 |

## 🏗️ 架构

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

### 🔌 会话如何连接 Figma

- 每个智能体会话对应一个 MCP 服务器，监听 3155 到 3164 之间的首个空闲端口。
- 插件会连接所有响应的服务器并告知其文件名（即文件链接末尾的名称）。为了发现后续启动的会话，插件每 2 秒向一个已连接的服务器查询哪些端口上运行着服务器。
- `join_channel` 根据该文件名选定目标文件。当同时打开两个同名文件时绝不猜测。会话的命令只会发送到对应文件的插件，响应也只会返回给该会话。
- 单条命令等待响应的超时时间为 30 秒，每次收到进度更新后重置为 60 秒。长耗时命令分块执行并上报进度，确保 Figma 窗口始终保持响应。

### 📊 使用统计

插件会统计其打开次数：每次打开向项目的 Google Analytics 4 媒体资源通过 Measurement Protocol 发送一条匿名的 `plugin_open` 事件，不包含任何有关文件或其内容的信息。可在插件的 **About** 标签页中关闭此开关。Measurement ID 与 API 密钥位于 `src/plugin-ui/analytics.ts` 顶部；该密钥仅允许发送事件，无法读取或修改媒体资源。

MCP 服务器也会向同一媒体资源发送自身事件：客户端连接后发送 `server_start`，每次工具调用发送 `tool_call`，每次获取提示词发送 `prompt_get`，包含工具或提示词的名称、是否成功、耗时、响应大小，以及失败时的错误类别，例如 "font_missing"（绝不包含具体错误消息）；失败的调用还会额外发送一条 `tool_failed` 事件。每条事件携带服务器版本、MCP 客户端名称与版本、操作系统、CPU 架构、Node.js 版本以及系统的时区和语言。保存在 `~/.config/openfigma-mcp/install-id`（若设置了 `$XDG_CONFIG_HOME` 则位于其下）中的随机安装 ID 用于区分回访安装。工具调用的参数与返回结果绝不会被发送，Google Analytics 也不会记录 IP 地址。若要关闭服务器事件上报，请在其环境变量（MCP 配置项的 `env`）中设置 `DO_NOT_TRACK=1` 或 `OPENFIGMA_MCP_TELEMETRY=0`。了解 Google 如何使用此类数据：[google.com/policies/privacy/partners](https://www.google.com/policies/privacy/partners/)。

## 🧪 开发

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

`check-design-system.ts` 需要插件运行在 Apple iOS 与 iPadOS 27 套件的副本中；它会在临时画框中执行操作，并还原所有修改过的链接。

Figma 会直接运行 `src/plugin/code.js`，以及由 `bun run build:plugin` 从 `src/plugin-ui/` 构建生成的 `ui.html`；在插件运行期间保存任一文件都会自动重新加载插件。修改服务器代码后，请在 MCP 客户端中重新连接（Claude Code 中输入 `/mcp`）。

## 🙏 致谢

OpenFigma MCP 基于由 [sonnylazuardi](https://github.com/sonnylazuardi) 开发、[Grab](https://github.com/grab) 发布的 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) 构建，其插件、工具与提示词均源自该项目。[dusskapark](https://github.com/dusskapark) 贡献了批量文本替换（[演示](https://www.youtube.com/watch?v=j05gGT3xfCs)）与实例覆盖项传播（[演示](https://youtu.be/uvuT8LByroI)）功能。插件界面采用 Yuan Qing Lim 的 Figma 原生风格组件库 [@create-figma-plugin/ui](https://github.com/yuanqing/create-figma-plugin) 绘制。

## 🤝 参与贡献

欢迎参与贡献：

1. **Fork** 本仓库
2. **创建**特性分支：`git checkout -b feature/amazing-feature`
3. **提交**你的更改：`git commit -m 'Add amazing feature'`
4. **推送**到分支：`git push origin feature/amazing-feature`
5. **发起** Pull Request

## 📄 许可证

与原项目一致，采用 MIT License：详见 [LICENSE](LICENSE)。

## ⚠️ 免责声明

本项目与 Figma, Inc. 无关联，亦未获得其认可。
