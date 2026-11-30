<div align="center">

[English](README.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · **简体中文**

# OpenFigma MCP

### 在 Claude Code、Cursor 或任何 MCP 智能体中读取和编辑 Figma 文件。

**正在根据 Figma 设计稿构建应用？让你的智能体直接读取文件，并与你一起编辑。**

[![MCP tools](https://img.shields.io/badge/MCP-66_tools-5c4ee5?style=flat-square)](#️-工具列表)
[![Bun](https://img.shields.io/badge/runtime-Bun-000000?style=flat-square&logo=bun&logoColor=white)](https://bun.sh)
[![Figma plugin](https://img.shields.io/badge/Figma-desktop_plugin-a259ff?style=flat-square&logo=figma&logoColor=white)](#-快速开始)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

[快速开始](#-快速开始) · [更新内容](#-更新内容) · [安装](#-安装) · [使用示例](#-使用示例) · [工具列表](#️-工具列表) · [架构](#️-架构) · [开发](#-开发)

<code>git clone https://github.com/mishafyi/OpenFigma-MCP.git</code>

<br />

<img src="assets/banner.png" alt="OpenFigma MCP：读取和编辑 Figma 文件，每个文件独立会话且无需中继，内置设计系统指南" width="1200" />

</div>

---

这是一个 MCP 服务器和 Figma 插件，可让 AI 智能体读取和编辑 Figma 与 FigJam 文件：页面、图层及其构成、组件及其属性、样式与变量、文本、自动布局、注释、原型交互，以及导出为图片。插件在 Figma 桌面应用中运行。

OpenFigma MCP 衍生自 [sonnylazuardi](https://github.com/sonnylazuardi) 开发的 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp)，无需运行中继服务，支持按文件独立会话，新增了 22 个工具并内置了设计系统指南。

## 🚀 快速开始

OpenFigma 在克隆仓库后通过 [Bun](https://bun.sh) 运行：

```bash
git clone https://github.com/mishafyi/OpenFigma-MCP.git
cd OpenFigma-MCP
bun install
```

### Claude Code

```bash
claude mcp add OpenFigma-MCP -- bun "$PWD/src/server/server.ts"
```

其他客户端请参阅：[安装](#-安装)。

### Figma

1. 在 Figma 桌面应用中，依次选择 **Plugins → Development → Import plugin from manifest…**，然后选择克隆仓库中的 `src/plugin/manifest.json`。
2. 打开一个文件，运行 **Plugins → Development → OpenFigma MCP**。插件窗口会列出当前已连接的会话。

Figma 仅在手动运行插件时才会启动它：重新打开文件后请再次运行插件。

### 向智能体提问

```text
Join Figma file <file key> and list the components on its Buttons page.
```

文件 key 是文件 URL 中 `/design/` 后面的那段 ID。

## 🆕 更新内容

OpenFigma MCP 保留了 Talk to Figma MCP 的全部 44 个工具，重构了会话连接 Figma 的方式，新增了 22 个工具与设计系统指南，并修复了命令超时、静默失败或失败后残留图层的问题。

### 🔌 无需中继，每个文件独立会话

Talk to Figma MCP 需要手动启动 WebSocket 中继（`bun socket`），并将插件中的频道名称复制到会话中。而在 OpenFigma 中，每个 MCP 服务器都会在 3155 到 3164 之间自动选择第一个空闲端口直接监听插件连接，插件也会自动连接到所有会话。会话通过 `join_channel` 和文件 key 选择目标文件：该会话的命令只会发送到对应文件，响应也只会返回给该会话，因此多个会话可以同时操作多个不同的文件。

后启动的会话会通过已连接的服务器被自动发现（已连接的服务器会列出当前有服务监听的端口），这样插件就不必反复尝试空端口，Figma 控制台也不会出现大量连接失败的报错。

### 🎨 理解设计系统

- 节点信息会详细说明图层的构成：实例的主组件、组件集、属性值、描述和文档链接；样式名称；各文本区段的文本样式；按名称展示的绑定变量；去除 Figma 默认值后的自动布局属性，以及针对未开启自动布局画框的 Figma 推断自动布局。
- `get_components_by_page` 会列出每个页面上的组件集和独立组件及其描述与文档链接；`set_documentation_links` 可批量设置或清除文档链接。
- `kits/` 目录为每个设计系统套件提供了一份指南，服务器指令会引导每个会话参考这些指南。`kits/ios-ipados-27.md` 说明了如何将 Apple 的 iOS 和 iPadOS 27 套件转换为 SwiftUI；套件中的每个元素都链接到 Apple Human Interface Guidelines 中的对应页面，可通过 [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP) 读取。

### 🧰 新增 22 个工具

| 领域 | 工具 |
|------|------|
| 页面 | `create_page`, `set_current_page` |
| 形状与矢量 | `create_ellipse`, `create_svg`, `create_slice`, `boolean_operation`, `group_nodes`, `ungroup_node` |
| 样式设置 | `set_gradient_fill`, `set_effects`（支持 Liquid Glass）, `set_node_properties`, `set_text_style`, `apply_style`, `bind_color_variable`, `get_variables` |
| 组件 | `get_components_by_page`, `set_documentation_links`, `get_instance_properties`, `set_instance_properties`, `detach_instance`, `create_component_from_node` |
| 导出 | `export_node_to_file` |

### 🛠️ 问题修复

- 当 Figma 窗口隐藏在后台时，耗时较长的命令依然能正常完成：插件在分批处理之间采用消息往返来暂停，而非定时器（Chromium 在隐藏窗口中每分钟只执行一次定时器）。原本会超时的 47 页组件列表读取现在仅需 214 ms。
- `get_reactions`、`scan_nodes_by_types`、`delete_multiple_nodes` 和 `create_connections` 的执行进度会实时传回会话，避免耗时任务在 30 秒时超时。
- 错误会原样返回 Figma 的原始提示（例如字体无法加载），并标记为工具错误，方便智能体准确获知失败原因。
- 创建类工具一旦失败不会残留半成品，例如字体加载失败时不会留下空白文本图层。
- 透明度（alpha）为 0 的颜色会保持完全透明。

## ✨ 功能特性

- 📄 **读取设计稿**：获取文档、页面、当前选中项以及任意节点及其内部构成
- 🧩 **组件**：支持实例、变体与属性、在实例之间复制覆盖项（overrides）以及文档链接
- ✏️ **创建元素**：画框（Frame）、分区（Section）、形状、使用任意已安装字体的文本、由 SVG 生成的矢量图层、切片（Slice）与页面
- 🎨 **样式**：纯色与渐变填充、图片填充、描边、圆角、包含 Liquid Glass 在内的特效、本地样式与颜色变量
- 📐 **自动布局**：排列方向与换行、内边距、对齐方式、尺寸调整模式与间距
- 🔤 **文本**：列出画框内的所有文本，支持批量替换文本与修改样式（包括组件实例内部的文本）
- 📝 **注释**：支持批量读取和写入 Figma 原生注释
- 🔀 **原型**：读取原型交互（reactions）并将其绘制为连线
- 🖼️ **导出**：导出为 PNG、JPG、SVG 或 PDF，可直接返回到对话中或保存到磁盘文件
- 📚 **设计系统指南**：每个套件对应一份指南，并写入每个会话的系统指令中

## 📦 安装

各客户端均通过 Bun 运行克隆仓库中的 `src/server/server.ts`：请将下方的 `/path/to/OpenFigma-MCP` 替换为你的实际克隆路径。

<details>
<summary><strong>📱 Claude Code</strong></summary>

```bash
claude mcp add OpenFigma-MCP -- bun /path/to/OpenFigma-MCP/src/server/server.ts
```

Claude Code 的服务器名称仅允许字母、数字、连字符和下划线，因此命名为 `OpenFigma-MCP`。

[📖 Claude Code MCP 文档](https://docs.anthropic.com/en/docs/claude-code/mcp)

</details>

<details>
<summary><strong>🖥️ Claude Desktop</strong></summary>

添加到 `~/Library/Application Support/Claude/claude_desktop_config.json`（macOS）或 `%APPDATA%\Claude\claude_desktop_config.json`（Windows）：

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

添加到 `~/.cursor/mcp.json`：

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

[📖 Cursor MCP 文档](https://docs.cursor.com/context/mcp)

</details>

<details>
<summary><strong>🔷 VS Code</strong></summary>

添加到工作区根目录下的 `.mcp.json`（VS Code 的便携配置格式）：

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

[📖 VS Code MCP 文档](https://code.visualstudio.com/docs/copilot/chat/mcp-servers)

</details>

<details>
<summary><strong>⚡ Zed</strong></summary>

添加到 Zed 的 `settings.json`：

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

[📖 Zed MCP 文档](https://zed.dev/docs/ai/mcp)

</details>

## 💬 使用示例

### 📄 读取设计
```
"描述选中的画框：它的布局、样式和所用的组件"
"列出每个页面上的组件及其文档链接"
"这个文件定义了哪些颜色变量？分别列出浅色和深色模式下的值"
```

### ✏️ 创建与编辑
```
"创建一个名为 Home 的 390×844 画框，使用垂直自动布局和 16 px 内边距"
"在选中的画框内绘制这个 SVG 图标"
"给这张卡片添加投影和 12 px 圆角"
```

### 🧩 组件
```
"将此页面上的所有按钮切换为 Secondary 变体"
"将选中卡片的覆盖属性复制到其他卡片上"
"将 Toggles 页面上的每个组件链接到对应的设计规范页面"
```

### 🔤 文本与注释
```
"将这个界面上的占位文本替换为正式文案"
"将这个界面旁边带编号的说明转换为 Figma 原生注释"
```

### 🔀 原型与导出
```
"将此页面的原型跳转流程绘制成连接线"
"将选中的画框以 2x 分辨率导出为 PNG"
```

## 🛠️ 工具列表

### 📄 文档与选择

| 工具 | 功能说明 |
|------|----------|
| `get_document_info` | 获取文档的所有页面以及当前页面的顶层节点 |
| `set_current_page` | 按 ID 或名称切换 Figma 当前页面，并获取该页面的顶层节点 |
| `get_selection` | 获取当前选中的节点：ID、名称、类型和可见性 |
| `read_my_design` | 获取每个选中节点的详细信息（格式与 `get_node_info` 相同） |
| `get_node_info` | 以精简后的 Figma REST JSON 格式返回节点及其子树，并包含其构成信息：`component`（实例的主组件、组件集、属性值、描述和文档链接）、`styles`、按区间划分的 `textStyles`、按名称显示的 `variables`、去除 Figma 默认值后的 `layout` 和 `inferredLayout`；隐藏图层带有 `visible: false` |
| `get_nodes_info` | 批量获取多个节点的 `get_node_info`；未找到的 ID 会被忽略 |
| `set_focus` | 选中指定节点并将视图滚动到该位置 |
| `set_selections` | 选中多个节点并将视图滚动到这些节点处 |

### ✏️ 创建元素

| 工具 | 功能说明 |
|------|----------|
| `create_frame` | 创建画框，可选配置填充、描边和自动布局 |
| `create_rectangle` | 创建矩形 |
| `create_ellipse` | 创建椭圆、圆、圆环（有描边无填充）或圆弧 |
| `create_text` | 使用任意已安装字体创建文本节点（`fontFamily`、`fontStyle`；未设置时默认为 Inter），支持设置对齐方式、固定宽度、行高和字间距 |
| `create_svg` | 根据 SVG 代码创建矢量图层（如同 Figma 的 SVG 导入）：线条、箭头、路径、图标 |
| `create_section` | 创建分区（Section），用于在画布上归组相关内容 |
| `create_slice` | 在下方内容之上创建导出切片区域，供 `export_node_to_file` 使用 |
| `create_page` | 创建新页面（Starter 计划的文件最多只能有 3 个页面） |

### 🔤 文本

| 工具 | 功能说明 |
|------|----------|
| `scan_text_nodes` | 扫描节点内的所有文本节点：文本内容、字体、位置、尺寸和图层路径 |
| `set_text_content` | 替换单个文本节点的文本内容 |
| `set_multiple_text_contents` | 批量设置多个文本节点的文本，每次处理 5 个 |
| `set_text_style` | 修改文本节点的字体、字号、对齐方式、行高、字间距或尺寸模式，同样支持实例内部的文本节点 |

### 📐 自动布局与间距

| 工具 | 功能说明 |
|------|----------|
| `set_layout_mode` | 设置画框的自动布局方向（`NONE`、`HORIZONTAL`、`VERTICAL`）与是否换行 |
| `set_padding` | 设置自动布局画框的内边距 |
| `set_axis_align` | 设置自动布局画框的主轴与交叉轴对齐方式 |
| `set_layout_sizing` | 设置自动布局画框的水平与垂直尺寸模式（`FIXED`、`HUG`、`FILL`） |
| `set_item_spacing` | 设置自动布局画框子元素之间的间距，以及换行后行与行之间的间距 |

### 🎨 样式设置

| 工具 | 功能说明 |
|------|----------|
| `set_fill_color` | 将节点的填充替换为单一纯色（RGBA，范围 0–1） |
| `set_stroke_color` | 将节点的描边替换为单一纯色，并设置描边粗细（未设置时默认为 1） |
| `set_gradient_fill` | 将节点的填充替换为线性、径向、角度或菱形渐变 |
| `set_image_fill` | 使用本地文件路径、URL 或 base64 数据为节点设置图片填充（`FILL`、`FIT`、`CROP` 或 `TILE`） |
| `set_corner_radius` | 设置节点的圆角半径，可作用于所有角或指定的角 |
| `set_effects` | 将节点的特效替换为投影、内阴影、图层模糊、背景模糊或 Liquid Glass |
| `set_node_properties` | 设置节点的不透明度、可见性、旋转角度、混合模式、裁剪、锁定、描边对齐、虚线或圆角平滑度 |

### 🗂️ 布局与组织

| 工具 | 功能说明 |
|------|----------|
| `move_node` | 设置节点相对于其父节点的位置 |
| `resize_node` | 调整节点的尺寸 |
| `set_parent` | 将节点移动到另一个父节点（分区、画框或编组）中，除非指定了 `x` 和 `y`，否则保持其在画布上的绝对位置不变 |
| `clone_node` | 在同一父节点内复制一个节点，并置于同级图层顶部 |
| `rename_node` | 重命名节点 |
| `group_nodes` / `ungroup_node` | 将多个节点编组，或解散编组/画框并保留其子节点 |
| `boolean_operation` | 使用联集、减去顶层、交集或差集组合多个形状 |
| `delete_node` / `delete_multiple_nodes` | 删除单个或多个节点 |

### 🧩 组件、样式与变量

| 工具 | 功能说明 |
|------|----------|
| `get_components_by_page` | 获取每个页面上的组件集以及不属于任何组件集的独立组件，包含其描述和文档链接；仅当变体自身带有描述或链接时才单独列出变体 |
| `get_local_components` | 获取所有本地组件：ID、名称和 key |
| `set_documentation_links` | 批量设置或清除组件、组件集、变体和样式的文档链接，并返回每一项的处理结果 |
| `create_component_instance` | 按 ID 创建本地组件的实例，或按 key 创建已发布组件的实例 |
| `get_instance_properties` / `set_instance_properties` | 获取或设置实例的变体及其布尔、文本和实例替换属性，包含所有允许的取值 |
| `get_instance_overrides` | 获取实例的覆盖属性（overrides） |
| `set_instance_overrides` | 将源实例的覆盖属性复制到多个目标实例上，并将目标实例切换到源实例的主组件 |
| `detach_instance` | 将实例（以及它所在的任何外层实例）解绑为普通画框 |
| `create_component_from_node` | 将节点转换为组件 |
| `get_styles` | 获取文档的本地颜色、文本、特效和网格样式 |
| `apply_style` | 应用本地填充、描边、文本或特效样式 |
| `get_variables` | 按集合获取本地变量，包含每个变量在各个模式下的值 |
| `bind_color_variable` | 按 ID 或名称将填充或描边颜色绑定到本地颜色变量 |

### 📝 注释

| 工具 | 功能说明 |
|------|----------|
| `get_annotations` | 获取节点及其后代节点上的所有注释 |
| `set_annotation` | 使用 Markdown 设置节点的注释（替换该节点原有的注释） |
| `set_multiple_annotations` | 为多个节点批量设置注释；每条注释会替换对应节点上的原有注释 |
| `scan_nodes_by_types` | 按指定类型扫描节点的后代节点，并返回它们的边界框 |

### 🔀 原型与连线

| 工具 | 功能说明 |
|------|----------|
| `get_reactions` | 获取节点的原型交互（reactions） |
| `set_default_connector` | 选择一个连接线作为 `create_connections` 复制的默认样式 |
| `create_connections` | 复制默认连接线来连接多对节点，每条连线可附带可选文本 |

### 🖼️ 导出

| 工具 | 功能说明 |
|------|----------|
| `export_node_as_image` | 将节点导出为图片（PNG、JPG、SVG 或 PDF）并直接返回到对话中 |
| `export_node_to_file` | 将节点或切片导出到磁盘文件，图片不会进入对话上下文 |

### 🔌 连接

| 工具 | 功能说明 |
|------|----------|
| `join_channel` | 通过文件 key 选择要操作的文件，并等待最多 10 秒让对应文件的插件完成连接 |

### 💡 提示词模板（Prompts）

| 提示词 | 引导智能体完成的操作 |
|--------|----------------------|
| `design_strategy` | 处理 Figma 设计稿的整体策略 |
| `read_design_strategy` | 读取与分析 Figma 设计稿 |
| `text_replacement_strategy` | 在整个设计稿中批量替换文本 |
| `annotation_conversion_strategy` | 将以普通图层绘制的标注转换为 Figma 原生注释 |
| `swap_overrides_instances` | 在实例之间复制覆盖属性 |
| `reaction_to_connector_strategy` | 结合 `get_reactions` 和 `create_connections` 将原型交互绘制为连接线 |

## 🏗️ 架构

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

### 🔌 会话如何连接到 Figma

- 每个智能体会话对应一个独立的 MCP 服务器，在 3155 到 3164 之间自动监听第一个空闲端口。
- 插件会连接到所有响应的服务器，并汇报当前文件的 key（即文件 URL 中 `/design/` 后面的 ID）。为了发现后启动的会话，插件会每隔 2 秒向已连接的服务器询问当前有哪些端口运行着服务器。
- `join_channel` 用于选定目标文件。某个会话发出的命令只会发送给该文件对应的插件，执行结果也只会返回给该会话。
- 每条命令默认等待 30 秒响应，每次收到进度更新后等待时间延长至 60 秒。耗时较长的命令会分块执行并汇报进度，从而保证 Figma 窗口保持流畅响应。

### 📊 使用情况统计

插件会通过 Measurement Protocol 向本项目的 Google Analytics 4 媒体资源发送匿名使用事件：`plugin_open`、连接到会话时的 `channel_join`，以及每次执行命令时的 `command_executed`（包含命令名称、是否成功、耗时与错误消息）。不会发送任何文件内容。Measurement ID 和 API 密钥位于 `src/plugin/ui.html` 统计代码块的顶部；该密钥仅允许发送事件，无法读取或修改统计属性。

## 🧪 开发

```bash
bun install
bunx tsc --noEmit                                         # types
bun scripts/check-sessions.ts                             # two sessions against a fake plugin
bun scripts/check-design-system.ts <file key> [check …]   # the design-system tools in a real file
```

`check-design-system.ts` 需要在 Apple 的 iOS 和 iPadOS 27 套件副本中运行插件；它会在一个临时画框中进行测试，并在结束后还原它所修改的每一个链接。

Figma 会直接运行 `src/plugin/code.js` 和 `ui.html`，在插件运行期间保存任一文件都会触发插件自动重载。修改服务器代码后，请在你的 MCP 客户端中重新连接服务器（在 Claude Code 中运行 `/mcp`）。

## 🙏 致谢

OpenFigma MCP 构建于 [sonnylazuardi](https://github.com/sonnylazuardi) 开发、由 [Grab](https://github.com/grab) 发布的 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) 之上，最初的插件、工具集和提示词模板均源于该项目。[dusskapark](https://github.com/dusskapark) 贡献了批量文本替换功能（[演示视频](https://www.youtube.com/watch?v=j05gGT3xfCs)）和实例覆盖属性复制功能（[演示视频](https://youtu.be/uvuT8LByroI)）。

## 🤝 参与贡献

欢迎提交贡献：

1. **Fork** 本仓库
2. **创建**特性分支：`git checkout -b feature/amazing-feature`
3. **提交**你的更改：`git commit -m 'Add amazing feature'`
4. **推送**到分支：`git push origin feature/amazing-feature`
5. **发起** Pull Request

## 📄 许可证

与原项目一样采用 MIT License：详见 [LICENSE](LICENSE)。

## ⚠️ 免责声明

本项目与 Figma, Inc. 没有任何关联，也未获得其背书。
