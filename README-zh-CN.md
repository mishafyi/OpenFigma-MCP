<div align="center">

[English](README.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · **简体中文**

# OpenFigma MCP

### 让 Claude Code、Cursor 或任何 AI 代理读取和编辑你的 Figma 设计。

**根据 Figma 设计构建应用？让代理亲自读取文件，并与你一起编辑。**

[![npm version](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![MCP tools](https://img.shields.io/badge/MCP-66_tools-5c4ee5?style=flat-square)](#️-工具列表)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-0d1117?style=flat-square)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.mishafyi/openfigma-mcp)
[![skills.sh](https://skills.sh/b/mishafyi/openfigma-mcp?style=flat-square)](https://skills.sh/mishafyi/openfigma-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-0d1117?style=flat-square)](https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP)
[![Figma plugin](https://img.shields.io/badge/Figma-desktop_plugin-a259ff?style=flat-square&logo=figma&logoColor=white)](#-快速开始)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

[快速开始](#-快速开始) · [更新内容](#-更新内容) · [安装](#-安装) · [用法示例](#-用法示例) · [工具列表](#️-工具列表) · [架构](#️-架构) · [开发](#-开发)

<code>npx -y @mishafyi/openfigma-mcp</code>

<br />

<img src="assets/banner.png" alt="OpenFigma MCP：读取和编辑 Figma 文件，单文件独立会话且无需中继，内置设计系统指南" width="1200" />

</div>

---

让代理根据一个画框编写页面代码、列出某个页面的组件，或替换画框中的文本：它会亲自读取 Figma 文件，并通过 Figma 桌面应用中的插件与你一起编辑。支持 Figma 与 FigJam 文件中的图层、组件及其属性、样式和变量、文本、自动布局、批注、原型交互，以及导出为图像。

OpenFigma MCP 是 [sonnylazuardi](https://github.com/sonnylazuardi) 开发的 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) 的分支（fork），无需运行中继服务，支持单文件独立会话，新增了 22 个工具并内置设计系统指南。

## 🚀 快速开始

### Claude Code

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

其他客户端：[安装](#-安装)。

### Figma

```bash
npx -y @mishafyi/openfigma-mcp plugin
```

该命令会把插件保存到主目录的 `OpenFigma plugin` 文件夹；再次运行即可更新。

1. 在 Figma 桌面应用中打开一个文件，通过 **Plugins → Development → Import plugin from manifest…** 选择该文件夹中的 `manifest.json`。
2. 运行 **Plugins → Development → OpenFigma MCP**。插件窗口会列出已连接的会话。

Figma 只有在手动运行插件时才会启动它：重新打开文件后请再次运行插件。

### Cursor · VS Code

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=OpenFigma-MCP&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtaXNoYWZ5aS9vcGVuZmlnbWEtbWNwIl19)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-VS_Code?style=flat-square&label=Install%20Server&color=0098FF)](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522OpenFigma-MCP%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540mishafyi%252Fopenfigma-mcp%2522%255D%257D)

### 向代理提问

```text
List the components on the Buttons page of https://www.figma.com/design/…
```

粘贴正在运行插件的文件链接即可，也可以使用文件名。

## 🆕 更新内容

OpenFigma MCP 保留了 Talk to Figma MCP 的全部 44 个工具，重构了会话连接 Figma 的方式，新增了 22 个工具和设计系统指南，并修复了命令超时、静默失败或残留图层等问题。

### 🔌 无需中继，单文件独立会话

Talk to Figma MCP 需要手动启动一个 WebSocket 中继（`bun socket`），并将插件中的频道名称复制到会话中。而在 OpenFigma 中，每个 MCP 服务器都会在 3155 到 3164 之间自动寻找第一个空闲端口直接监听插件，插件也会自动连接到所有会话。会话通过 `join_channel` 和文件链接指定要操作的文件：其命令只会发往该文件，响应也只会返回给该会话，因此多个会话可以同时处理多个文件。

较晚启动的会话会通过已连接的服务器被发现（已连接的服务器会列出有服务运行的端口），因此插件不会不断轮询空闲端口，Figma 控制台也不会出现连接失败的报错。

### 🎨 原生理解设计系统

- 节点信息会详细说明图层的构成：实例的主组件、组件集、属性值、描述和文档链接；样式名称；按区间划分的文本样式；按名称绑定的变量；剔除 Figma 默认值后的自动布局属性，以及针对未开启自动布局的画框提供的 Figma 推断自动布局。
- `get_components_by_page` 会列出每个页面上的组件集和独立组件及其描述与文档链接；`set_documentation_links` 可以批量设置或清除这些链接。
- `kits/` 目录下存放了各个设计系统套件的指南，服务器的指令会将每个会话引导至该目录。`kits/ios-ipados-27.md` 说明了如何将 Apple 的 iOS 和 iPadOS 27 套件转化为 SwiftUI；套件中的每个元素都链接到 Apple Human Interface Guidelines 中的对应页面，并可由 [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP) 读取。

### 🧰 新增 22 个工具

| 领域 | 工具 |
|------|-------|
| 页面 | `create_page`, `set_current_page` |
| 形状与矢量 | `create_ellipse`, `create_svg`, `create_slice`, `boolean_operation`, `group_nodes`, `ungroup_node` |
| 样式 | `set_gradient_fill`, `set_effects`（包含 Liquid Glass）, `set_node_properties`, `set_text_style`, `apply_style`, `bind_color_variable`, `get_variables` |
| 组件 | `get_components_by_page`, `set_documentation_links`, `get_instance_properties`, `set_instance_properties`, `detach_instance`, `create_component_from_node` |
| 导出 | `export_node_to_file` |

### 🛠️ 修复与改进

- 耗时较长的命令在 Figma 窗口隐藏时也能顺利完成：插件使用消息往返（message round trip）代替定时器进行暂停（Chromium 在隐藏窗口中每分钟才触发一次定时器）。原本会超时的 47 页组件列表读取现在仅需 214 毫秒。
- `get_reactions`、`scan_nodes_by_types`、`delete_multiple_nodes` 和 `create_connections` 的执行进度会实时回传给会话，避免长任务在 30 秒时超时。
- 错误会直接返回 Figma 的原生报错信息（例如字体无法加载）并标记为工具错误，让代理清楚知道失败原因。
- 创建类工具如果执行失败，不会在画布上残留半成品（例如字体加载失败时不会留下空白文本图层）。
- Alpha 值为 0 的颜色会保持透明。

## ✨ 功能特性

- 📄 **读取设计**：读取文档、页面、选中项以及任意节点及其详细构成
- 🧩 **组件**：支持实例、变体与属性、在实例之间复制覆盖项（overrides）以及文档链接
- ✏️ **创建**：创建画框（frame）、分区（section）、形状、任意已安装字体的文本、基于 SVG 的矢量图层、切片（slice）和页面
- 🎨 **样式**：纯色与渐变填充、图像、描边、圆角半径、包含 Liquid Glass 在内的特效、本地样式以及颜色变量
- 📐 **自动布局**：排列方向与换行、内边距、对齐方式、尺寸调整模式与间距
- 🔤 **文本**：列出画框内的所有文本，批量替换并修改样式（同样支持实例内部的文本）
- 📝 **批注**：批量读取和写入 Figma 原生批注
- 🔀 **原型**：读取原型交互并将其绘制为连接线
- 🖼️ **导出**：将设计导出为 PNG、JPG、SVG 或 PDF，可直接返回到对话中或保存到文件
- 📚 **设计系统指南**：每个设计套件对应一份指南，并在每个会话的指令中自动引用

## 📦 安装

所有客户端均在 Node.js 18 或更高版本下通过 `npx` 直接从 npm 运行服务器。

<details>
<summary><strong>📱 Claude Code</strong></summary>

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

Claude Code 的服务器名称仅允许使用字母、数字、连字符和下划线，因此命名为 `OpenFigma-MCP`。

[📖 Claude Code MCP 文档](https://docs.anthropic.com/en/docs/claude-code/mcp)

</details>

<details>
<summary><strong>🖥️ Claude Desktop</strong></summary>

将以下内容添加到 `~/Library/Application Support/Claude/claude_desktop_config.json`（macOS）或 `%APPDATA%\Claude\claude_desktop_config.json`（Windows）：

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

将以下内容添加到 `~/.cursor/mcp.json`：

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

将以下内容添加到工作区根目录下的 `.mcp.json`（VS Code 的便携配置格式）：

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

将以下内容添加到 Zed 的 `settings.json`：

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

## 💬 用法示例

### 📄 读取设计
```
"描述选中的画框：包括它的布局、样式和组件"
"列出每个页面上的组件及其文档链接"
"这个文件定义了哪些浅色和深色模式下的颜色变量？"
```

### ✏️ 创建与编辑
```
"创建一个名为 Home 的 390×844 画框，使用垂直自动布局和 16 px 内边距"
"在选中的画框内绘制这个 SVG 图标"
"给卡片添加投影和 12 px 的圆角"
```

### 🧩 组件
```
"将此页面上的所有按钮切换为 Secondary 变体"
"将选中卡片的覆盖属性复制到其他卡片上"
"将 Toggles 页面上的每个组件链接到对应的设计规范页面"
```

### 🔤 文本与批注
```
"将这个屏幕上的占位文本替换为真实文案"
"将这个屏幕旁边的编号说明转换为 Figma 原生批注"
```

### 🔀 原型与导出
```
"将此页面的原型流程绘制成连接线"
"将选中的画框按 2x 倍率导出为 PNG"
```

## 🛠️ 工具列表

### 📄 文档与选中项

| 工具 | 功能说明 |
|------|--------------|
| `get_document_info` | 获取文档的所有页面以及当前页面的顶层节点 |
| `set_current_page` | 按 ID 或名称切换 Figma 的当前页面，并获取该页面的顶层节点 |
| `get_selection` | 获取当前选中的节点：ID、名称、类型和可见性 |
| `read_my_design` | 获取每个选中节点的详细信息（格式与 `get_node_info` 相同） |
| `get_node_info` | 以精简后的 Figma REST JSON 格式返回节点及其子树，并附带构成详情：`component`（实例的主组件、组件集、属性值、描述和文档链接）、`styles`、按区间划分的 `textStyles`、按名称标记的 `variables`、剔除 Figma 默认值后的 `layout` 和 `inferredLayout`；隐藏图层会标记 `visible: false` |
| `get_nodes_info` | 批量获取多个节点的 `get_node_info`；未找到的 ID 会被忽略 |
| `set_focus` | 选中指定节点并将视口滚动至该节点 |
| `set_selections` | 选中多个节点并将视口滚动至这些节点 |

### ✏️ 创建元素

| 工具 | 功能说明 |
|------|--------------|
| `create_frame` | 创建画框（frame），可选择设置填充、描边和自动布局 |
| `create_rectangle` | 创建矩形 |
| `create_ellipse` | 创建椭圆、圆、圆环（仅描边无填充）或圆弧 |
| `create_text` | 使用任意已安装字体创建文本节点（`fontFamily`、`fontStyle`；未设置时默认为 Inter），支持对齐方式、固定宽度、行高和字间距 |
| `create_svg` | 根据 SVG 代码创建矢量图层（效果等同于 Figma 的 SVG 导入）：线条、箭头、路径、图标 |
| `create_section` | 在画布上创建分区（section）以归组相关内容 |
| `create_slice` | 在指定区域上方创建导出切片（slice），供 `export_node_to_file` 使用 |
| `create_page` | 创建页面（Starter 计划的文件最多只能有 3 个页面） |

### 🔤 文本

| 工具 | 功能说明 |
|------|--------------|
| `scan_text_nodes` | 扫描节点内部的所有文本节点：返回文本内容、字体、位置、尺寸和图层路径 |
| `set_text_content` | 替换单个文本节点的文本内容 |
| `set_multiple_text_contents` | 批量设置多个文本节点的文本（每次最多处理 5 个） |
| `set_text_style` | 修改文本节点的字体、字号、对齐方式、行高、字间距或尺寸模式，同样支持实例内部的文本节点 |

### 📐 自动布局与间距

| 工具 | 功能说明 |
|------|--------------|
| `set_layout_mode` | 设置画框的自动布局方向（`NONE`、`HORIZONTAL`、`VERTICAL`）及是否换行 |
| `set_padding` | 设置自动布局画框的内边距 |
| `set_axis_align` | 设置自动布局画框的主轴与交叉轴对齐方式 |
| `set_layout_sizing` | 设置自动布局画框的水平和垂直尺寸调整模式（`FIXED`、`HUG`、`FILL`） |
| `set_item_spacing` | 设置自动布局画框内子元素之间的间距以及换行后的行间距 |

### 🎨 样式

| 工具 | 功能说明 |
|------|--------------|
| `set_fill_color` | 将节点的填充替换为单一纯色（RGBA，范围 0–1） |
| `set_stroke_color` | 将节点的描边替换为单一纯色，并设置描边粗细（未设置时默认为 1） |
| `set_gradient_fill` | 将节点的填充替换为线性、径向、角度或菱形渐变 |
| `set_image_fill` | 使用文件路径、URL 或 base64 数据中的图像填充节点（支持 `FILL`、`FIT`、`CROP` 或 `TILE` 模式） |
| `set_corner_radius` | 设置节点的圆角半径（可统一设置所有角或单独设置指定角） |
| `set_effects` | 将节点的特效替换为投影、内阴影、图层模糊、背景模糊或 Liquid Glass |
| `set_node_properties` | 设置节点的不透明度、可见性、旋转角度、混合模式、裁剪、锁定状态、描边对齐、虚线或圆角平滑度 |

### 🗂️ 布局与组织

| 工具 | 功能说明 |
|------|--------------|
| `move_node` | 设置节点相对于其父节点的位置 |
| `resize_node` | 调整节点的尺寸 |
| `set_parent` | 将节点移入另一个父节点（分区、画框或编组），除非指定了 `x` 和 `y`，否则保持其在画布上的绝对位置不变 |
| `clone_node` | 在同一父节点内复制节点，并置于同级图层的最上方 |
| `rename_node` | 重命名节点 |
| `group_nodes` / `ungroup_node` | 将多个节点编组，或解散编组/画框并保留其子节点 |
| `boolean_operation` | 对形状执行布尔运算：联集（union）、减去顶层（subtract）、交集（intersect）或差集（exclude） |
| `delete_node` / `delete_multiple_nodes` | 删除单个或多个节点 |

### 🧩 组件、样式与变量

| 工具 | 功能说明 |
|------|--------------|
| `get_components_by_page` | 获取每个页面上的组件集和独立组件及其描述与文档链接；变体仅在拥有独立描述或链接时才会列出 |
| `get_local_components` | 获取所有本地组件：ID、名称和 key |
| `set_documentation_links` | 批量设置或清除组件、组件集、变体和样式的文档链接，并返回每一项的处理结果 |
| `create_component_instance` | 按 ID 创建本地组件的实例，或按 key 创建已发布组件的实例 |
| `get_instance_properties` / `set_instance_properties` | 获取或设置实例的变体及其布尔、文本和实例替换属性（附带所有允许的取值） |
| `get_instance_overrides` | 获取实例的覆盖属性（overrides） |
| `set_instance_overrides` | 将源实例的覆盖属性复制到目标实例上，并将目标实例切换为源实例的主组件 |
| `detach_instance` | 将实例（及其所在的外层实例）解绑为普通画框 |
| `create_component_from_node` | 将节点转换为组件 |
| `get_styles` | 获取文档的本地颜色、文本、特效和网格样式 |
| `apply_style` | 应用本地填充、描边、文本或特效样式 |
| `get_variables` | 按集合获取本地变量，包含每个变量在各个模式下的值 |
| `bind_color_variable` | 按 ID 或名称将填充或描边颜色绑定到本地颜色变量 |

### 📝 批注

| 工具 | 功能说明 |
|------|--------------|
| `get_annotations` | 获取节点及其子代节点上的所有批注 |
| `set_annotation` | 使用 Markdown 设置节点的批注（会替换该节点原有的批注） |
| `set_multiple_annotations` | 为多个节点添加批注；每条批注都会替换对应节点上原有的批注 |
| `scan_nodes_by_types` | 按指定类型扫描节点的子代节点，并返回它们的边界框（bounding boxes） |

### 🔀 原型与连接线

| 工具 | 功能说明 |
|------|--------------|
| `get_reactions` | 获取节点的原型交互（reactions） |
| `set_default_connector` | 选择一个连接线作为 `create_connections` 复制的默认模板 |
| `create_connections` | 复制默认连接线来连接多对节点，每条连接线可附带可选文本 |

### 🖼️ 导出

| 工具 | 功能说明 |
|------|--------------|
| `export_node_as_image` | 将节点导出为图像（PNG、JPG、SVG 或 PDF）并直接返回到对话中 |
| `export_node_to_file` | 将节点或切片导出到磁盘文件，避免图像占用对话上下文 |

### 🔌 连接

| 工具 | 功能说明 |
|------|--------------|
| `join_channel` | 通过文件链接或名称选择要操作的文件，并最多等待 10 秒让对应的插件完成连接 |

### 💡 提示词（Prompts）

| 提示词 | 引导代理完成的任务 |
|--------|--------------------------|
| `design_strategy` | 处理 Figma 设计的整体策略 |
| `read_design_strategy` | 读取与解析 Figma 设计 |
| `text_replacement_strategy` | 在整个设计稿中批量替换文本 |
| `annotation_conversion_strategy` | 将以普通图层绘制的批注转换为 Figma 原生批注 |
| `swap_overrides_instances` | 在组件实例之间复制覆盖属性 |
| `reaction_to_connector_strategy` | 结合 `get_reactions` 和 `create_connections` 将原型交互绘制为连接线 |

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

### 🔌 会话如何连接到 Figma

- 每个代理会话对应一个独立的 MCP 服务器，会在 3155 到 3164 之间自动选择第一个空闲端口进行监听。
- 插件会连接到所有响应的服务器，并向其发送当前文件的 key（即文件 URL 中 `/design/` 后面的 ID）。为了发现较晚启动的会话，插件会每隔 2 秒向已连接的服务器询问当前有哪些端口运行着服务器。
- `join_channel` 用于选定目标文件。会话发出的命令只会发送给该文件对应的插件，响应也只会返回给该会话。
- 单条命令默认等待响应的时间为 30 秒，每次收到进度更新后超时时间会延长至 60 秒。耗时较长的命令会分块执行并汇报进度，从而保持 Figma 窗口流畅响应。

### 📊 使用情况分析

插件会通过 Measurement Protocol 向本项目的 Google Analytics 4 媒体资源发送匿名使用事件：打开插件时发送 `plugin_open`，连接到会话时发送 `channel_join`，每次执行命令时发送 `command_executed`（包含命令名称、是否成功、耗时和错误信息）。不会发送任何文件内容。Measurement ID 和 API 密钥位于 `src/plugin-ui/analytics.ts` 的顶部；该密钥仅允许发送事件，无法读取或修改媒体资源。

MCP 服务器也会向同一媒体资源发送自己的事件：启动时发送 `server_start`，每次调用发送 `tool_call`，包含工具名称、是否成功、耗时、回答大小，以及抛出异常时错误的类别（从不包含错误消息）。每个事件都附带服务器版本、MCP 客户端的名称和版本、操作系统、CPU 架构和 Node.js 版本。保存在 `~/.config/openfigma-mcp/install-id`（设置了 `$XDG_CONFIG_HOME` 时位于其下）的随机安装 ID 用于区分再次使用的安装。调用参数和回答从不发送，Google Analytics 也不记录 IP 地址。要关闭服务器的事件，请在服务器环境（MCP 配置的 `env`）中设置 `DO_NOT_TRACK=1` 或 `OPENFIGMA_MCP_TELEMETRY=0`。Google 如何使用这些数据：[google.com/policies/privacy/partners](https://www.google.com/policies/privacy/partners/)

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

运行 `check-design-system.ts` 时，需要在 Apple iOS 和 iPadOS 27 套件的副本中保持插件运行；它会在一个临时画框中进行测试，并在结束后还原它所修改的每一个链接。

Figma 会直接运行 `src/plugin/code.js`，以及由 `bun run build:plugin` 从 `src/plugin-ui/` 构建的 `ui.html`；如果在插件运行期间保存了这两个文件中的任何一个，Figma 会自动重新加载插件。修改服务器代码后，请在 MCP 客户端中重新连接服务器（在 Claude Code 中运行 `/mcp`）。

## 🙏 致谢

OpenFigma MCP 基于 [sonnylazuardi](https://github.com/sonnylazuardi) 开发、由 [Grab](https://github.com/grab) 发布的 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) 构建，最初的插件、工具和提示词均源于该项目。[dusskapark](https://github.com/dusskapark) 贡献了批量文本替换（[演示](https://www.youtube.com/watch?v=j05gGT3xfCs)）和实例覆盖属性传递（[演示](https://youtu.be/uvuT8LByroI)）功能。

## 🤝 参与贡献

欢迎提交贡献：

1. **Fork** 本仓库
2. **创建**特性分支：`git checkout -b feature/amazing-feature`
3. **提交**你的更改：`git commit -m 'Add amazing feature'`
4. **推送**到该分支：`git push origin feature/amazing-feature`
5. **发起** Pull Request

## 📄 许可证

与原项目相同，采用 MIT 许可证：详见 [LICENSE](LICENSE)。

## ⚠️ 免责声明

本项目与 Figma, Inc. 没有任何关联，也未获得其官方背书。
