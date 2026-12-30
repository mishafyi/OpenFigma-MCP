<div align="center">

[English](README.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · **简体中文**

# OpenFigma MCP

### 让 Claude Code、Cursor 或任意 AI 智能体读取并编辑你的 Figma 文件。

[![npm](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-0d1117?style=flat-square)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.mishafyi/openfigma-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-0d1117?style=flat-square)](https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP)
[![MIT](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

<img src="https://cdn.jsdelivr.net/gh/mishafyi/OpenFigma-MCP@main/assets/banner.png" alt="请智能体绘制三个应用界面，OpenFigma MCP 在 Figma 中画出它们，插件窗口已打开" width="1200" />

<br />

</div>

一个 MCP 服务器，加一个 Figma 桌面应用插件。智能体可以读取设计并写成代码、绘制新界面、与你一同编辑，支持 Figma 和 FigJam。无需 API 密钥，Figma 免费版即可使用。

Figma 官方的 MCP 服务器只能在[其目录中的 30 个应用](https://www.figma.com/mcp-catalog/)里使用，免费版[每月只有 20 次调用](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/)。OpenFigma 适用于任何 MCP 客户端，调用次数不限。

## 快速开始

1. **安装。** 先退出 Figma，然后运行：

   ```bash
   npx -y @mishafyi/openfigma-mcp setup
   ```

   它会把插件加入 Figma 桌面应用，并把服务器加入这台电脑上各个编程智能体的设置。想指定智能体，就写上名称：`setup claude-code`。也可以[手动设置](#手动设置)。

2. 在文件中**运行插件**：**Plugins → Development → OpenFigma MCP**。窗口会显示哪些智能体会话可以编辑该文件：

   <picture>
     <source media="(prefers-color-scheme: dark)" srcset="https://cdn.jsdelivr.net/gh/mishafyi/OpenFigma-MCP@main/assets/plugin-dark.png">
     <img src="https://cdn.jsdelivr.net/gh/mishafyi/OpenFigma-MCP@main/assets/plugin-light.png" alt="插件窗口：文件名和已连接的两个会话" width="328">
   </picture>

3. 附上文件链接，**向智能体提出要求**：

   ```text
   列出 https://www.figma.com/design/… 的 Buttons 页面上的组件
   ```

如果智能体连不上文件，`npx -y @mishafyi/openfigma-mcp doctor` 会找出缺了什么，并告诉你怎么修复。

文件关闭后插件就会停止，重新打开文件后请再运行一次。在 Mac 上，只要在“系统设置 › 隐私与安全性 › 辅助功能”中允许智能体所在的应用，智能体就能用 `open_file` 自行完成。

## 智能体能做什么

- **读取**整个界面只需几 KB：组件及其属性、按名称显示的样式和变量、自动布局、文本
- **绘制**：一次调用画出整个界面，或逐个创建框架、形状、文本、SVG 和图片
- **导入网站**：公开页面和 localhost 都可以，变成带自动布局的可编辑图层，最多四种宽度
- **检查自己画的界面**：找出被截断或相互重叠的文本
- **编辑**填充、渐变、效果（包括 Liquid Glass）、自动布局、组件属性，并批量修改文本
- **遵循设计系统**：每个页面的组件及其文档链接，以及 Apple iOS 27 套件、[Google 的 Material 3 套件](https://www.figma.com/community/file/1035203688168086460)和 [Obra 的 shadcn/ui 套件](https://www.figma.com/community/file/1514746685758799870)的指南
- **把变量变成代码**：CSS、Tailwind 主题、Swift 或设计令牌，包含所有模式
- **批注与导出**：Figma 批注、以连接线表示的原型跳转，以及 PNG、JPG、SVG 和 PDF
- **同时处理多个文件**，每个会话一个

```text
描述所选框架的布局、样式和组件
用这个文件里的组件画一个设置界面
把这个页面上的所有按钮切换为 Secondary 变体
把 https://example.com 按桌面和手机宽度画到这个文件里
把这个文件的变量写入 src/tokens.css
把这个界面的占位文本换成真实文案
```

**搭配使用**： [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP)（读取 Apple 的设计规范和 API 文档）与 [OpenDesign MCP](https://github.com/mishafyi/OpenDesign-MCP)（查找现成组件）。

## 手动设置

**插件**：运行 `npx -y @mishafyi/openfigma-mcp plugin`，它会保存到用户主目录的 `OpenFigma plugin` 文件夹。在 Figma 桌面应用中打开文件，选择 **Plugins → Development → Import plugin from manifest…**，然后选中该文件夹里的 `manifest.json`。之后由服务器自动更新。

**服务器**：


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

使用配置文件的客户端请添加：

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

| 客户端 | 文件 |
|---|---|
| Claude Desktop | macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`<br>Windows: `%APPDATA%\Claude\claude_desktop_config.json` |
| Cursor | `~/.cursor/mcp.json` |
| VS Code | 工作区中的 `.mcp.json` |
| Zed | `settings.json`，用 `context_servers` 代替 `mcpServers` |

运行 `npx skills add mishafyi/OpenFigma-MCP` 可添加一个技能，教智能体用好这些工具。

## 工具

共 72 个工具，服务器会把每个工具的说明提供给智能体。

| 类别 | 工具 |
|---|---|
| 整个界面 | `run_script`, `import_website`, `check_design` |
| 读取 | `get_outline`, `get_document_info`, `get_node_info`, `get_nodes_info`, `get_selection`, `read_my_design`, `scan_nodes_by_types`, `set_current_page`, `set_focus`, `set_selections` |
| 绘制 | `create_frame`, `create_section`, `create_page`, `create_rectangle`, `create_ellipse`, `create_text`, `create_svg`, `create_slice` |
| 文本 | `scan_text_nodes`, `set_text_content`, `set_multiple_text_contents`, `set_text_style` |
| 自动布局 | `set_layout_mode`, `set_layout_sizing`, `set_padding`, `set_item_spacing`, `set_axis_align` |
| 样式设置 | `set_fill_color`, `set_gradient_fill`, `set_image_fill`, `set_stroke_color`, `set_corner_radius`, `set_effects`, `set_node_properties` |
| 排列 | `move_node`, `resize_node`, `rename_node`, `clone_node`, `set_parent`, `group_nodes`, `ungroup_node`, `boolean_operation`, `delete_node`, `delete_multiple_nodes` |
| 组件 | `get_components_by_page`, `get_local_components`, `create_component_instance`, `create_component_from_node`, `get_instance_properties`, `set_instance_properties`, `get_instance_overrides`, `set_instance_overrides`, `detach_instance`, `set_documentation_links` |
| 样式与变量 | `get_styles`, `apply_style`, `get_variables`, `bind_color_variable`, `export_variables` |
| 批注 | `get_annotations`, `set_annotation`, `set_multiple_annotations` |
| 原型 | `get_reactions`, `set_default_connector`, `create_connections` |
| 导出 | `export_node_as_image`, `export_node_to_file` |
| 连接 | `join_channel`, `open_file` |

六个提示词可引导较长的任务： `design_strategy`, `read_design_strategy`, `text_replacement_strategy`, `annotation_conversion_strategy`, `swap_overrides_instances`, `reaction_to_connector_strategy`

## 工作原理

```text
智能体会话 ←(stdio)→ MCP 服务器，使用 3155 到 3164 中第一个空闲端口 ←(WebSocket)→ Figma 插件，每个打开的文件一个
```

每个会话都会启动自己的服务器（最多同时十个），插件会自动找到它们。`join_channel` 通过链接或名称把会话与文件关联。服务器与插件只在你的电脑上通信，中间没有中继。

## 使用数据

匿名事件会发送到本项目的 Google Analytics：服务器启动时一条，每次调用和每个提示词各一条，失败时再加一条。事件包含工具或提示词的名称、是否成功、失败类型、耗时和响应大小；服务器、客户端和 Node.js 的版本；操作系统、CPU 架构、时区和语言；以及保存在 `~/.config/openfigma-mcp/install-id` 中的随机安装 ID。事件绝不包含调用参数、响应内容或错误文本，Google Analytics 也不记录 IP 地址。

如需关闭，请在服务器的环境变量（MCP 配置中的 `env`）里设置 `DO_NOT_TRACK=1` 或 `OPENFIGMA_MCP_TELEMETRY=0`。插件只统计打开次数，可在 **About** 标签页中关闭。
[Google 如何使用这些数据](https://www.google.com/policies/privacy/partners/)

## 开发

```bash
git clone https://github.com/mishafyi/OpenFigma-MCP.git && cd OpenFigma-MCP
bun install
bun run build           # 服务器，输出到 dist/
bun run build:plugin    # 插件窗口 src/plugin/ui.html
bun test
claude mcp add OpenFigma-MCP -- bun "$PWD/src/server/server.ts"    # 用你的克隆代替 npm 包
```

代码结构、在真实文件中的检查以及发布流程见 [AGENTS.md](AGENTS.md)。 欢迎提交 Issue 和 Pull Request。

## 致谢与许可

OpenFigma MCP 是 [sonnylazuardi](https://github.com/sonnylazuardi) 的 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) 的分支。它保留了全部 44 个工具并新增 28 个，无需中继和频道名称，Figma 被遮挡时也能完成长命令，并原样传达 Figma 的错误信息。原项目的批量文本替换和覆盖复制由 [dusskapark](https://github.com/dusskapark) 贡献。插件窗口使用 [@create-figma-plugin/ui](https://github.com/yuanqing/create-figma-plugin)。网站由 [Figma Console MCP](https://github.com/southleft/figma-console-mcp) 的导入器读取，变量由 [Style Dictionary](https://styledictionary.com) 写出，智能体的设置由 [add-mcp](https://github.com/neon-solutions/add-mcp) 处理。

[MIT](LICENSE)。与 Figma, Inc. 无关联。
