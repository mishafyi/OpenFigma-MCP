<div align="center">

**English** · [日本語](README-ja.md) · [한국어](README-ko.md) · [简体中文](README-zh-CN.md)

# OpenFigma MCP

### Let Claude Code, Cursor or any AI agent read and edit your Figma files.

[![npm](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-0d1117?style=flat-square)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.mishafyi/openfigma-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-0d1117?style=flat-square)](https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP)
[![MIT](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

<img src="https://cdn.jsdelivr.net/gh/mishafyi/OpenFigma-MCP@main/assets/banner.png" alt="An agent is asked for three app screens, and OpenFigma MCP draws them in Figma, with its plugin open" width="1200" />

<br />

</div>

An MCP server and a plugin for the Figma desktop app. Your agent reads a design to code it, draws new screens and edits
them with you, in Figma and FigJam. No API key, and Figma's free plan is enough.

Figma's own MCP server works only in the [30 apps of its catalog](https://www.figma.com/mcp-catalog/), and the free plan gets [20 calls a month](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/). This one works in
any MCP client, as often as you like.

## Quick start

1. **Set it up.** Quit Figma, then:

   ```bash
   npx -y @mishafyi/openfigma-mcp setup
   ```

   This puts the plugin into the Figma desktop app and the server into the settings of the coding agents on your computer. To choose the
   agent, name it: `setup claude-code`. [By hand](#by-hand) works too.

2. **Run the plugin** in your file: **Plugins → Development → OpenFigma MCP**. Its window shows which agent sessions can edit the file:

   <picture>
     <source media="(prefers-color-scheme: dark)" srcset="https://cdn.jsdelivr.net/gh/mishafyi/OpenFigma-MCP@main/assets/plugin-dark.png">
     <img src="https://cdn.jsdelivr.net/gh/mishafyi/OpenFigma-MCP@main/assets/plugin-light.png" alt="The plugin's window: the file's name and the two agent sessions connected to it" width="328">
   </picture>

3. **Ask your agent**, with the file's link:

   ```text
   List the components on the Buttons page of https://www.figma.com/design/…
   ```

`npx -y @mishafyi/openfigma-mcp doctor` finds what is missing when an agent doesn't reach your file, and says how to repair it.

A plugin stops when its file closes, so run it again after reopening the file. On a Mac your agent can do that with
`open_file`, once you allow its app in System Settings › Privacy & Security › Accessibility.

## What your agent can do

- **Read** a whole screen in a few KB: components with their properties, styles and variables by name, auto layout, text
- **Draw** a whole screen in one call, or frames, shapes, text, SVGs and images one by one
- **Bring in a website**, your localhost too, as editable layers with auto layout, at up to four widths
- **Check its own drawing** for texts that are cut or printed over each other
- **Edit** fills, gradients, effects (Liquid Glass too), auto layout, component properties, and text in bulk
- **Follow a design system**: each page's components with their documentation links, and guides to Apple's iOS 27 kit, [Google's Material 3 kit](https://www.figma.com/community/file/1035203688168086460) and [Obra's shadcn/ui kit](https://www.figma.com/community/file/1514746685758799870)
- **Turn variables into code**: CSS, a Tailwind theme, Swift, or design tokens, with every mode
- **Annotate and export**: Figma's annotations, prototype links as connector lines, PNG, JPG, SVG and PDF
- **Work in several files at once**, one per session

```text
Describe the selected frame: its layout, styles and components.
Draw a settings screen with the components of this file.
Switch every button on this page to its Secondary variant.
Draw https://example.com in this file, as a desktop and as a phone page.
Write this file's variables to src/tokens.css.
Replace the placeholder text on this screen with real copy.
```

**Works well with**: [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP), which reads Apple's guidelines and API docs, and [OpenDesign MCP](https://github.com/mishafyi/OpenDesign-MCP), which finds ready-made components.

## By hand

**The plugin**: `npx -y @mishafyi/openfigma-mcp plugin` saves it in the folder `OpenFigma plugin` in your home folder. In the Figma desktop app,
open a file, choose **Plugins → Development → Import plugin from manifest…** and pick `manifest.json` in that folder. From then on the server
updates it.

**The server**:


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

Clients with a configuration file take this:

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

| Client | File |
|---|---|
| Claude Desktop | macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`<br>Windows: `%APPDATA%\Claude\claude_desktop_config.json` |
| Cursor | `~/.cursor/mcp.json` |
| VS Code | `.mcp.json` in the workspace |
| Zed | `settings.json`, with `context_servers` in place of `mcpServers` |

`npx skills add mishafyi/OpenFigma-MCP` adds a skill with the tools' best use.

## Tools

72 tools. Your agent gets each one's description from the server.

| Area | Tools |
|---|---|
| Whole screens | `run_script`, `import_website`, `check_design` |
| Reading | `get_outline`, `get_document_info`, `get_node_info`, `get_nodes_info`, `get_selection`, `read_my_design`, `scan_nodes_by_types`, `set_current_page`, `set_focus`, `set_selections` |
| Drawing | `create_frame`, `create_section`, `create_page`, `create_rectangle`, `create_ellipse`, `create_text`, `create_svg`, `create_slice` |
| Text | `scan_text_nodes`, `set_text_content`, `set_multiple_text_contents`, `set_text_style` |
| Auto layout | `set_layout_mode`, `set_layout_sizing`, `set_padding`, `set_item_spacing`, `set_axis_align` |
| Styling | `set_fill_color`, `set_gradient_fill`, `set_image_fill`, `set_stroke_color`, `set_corner_radius`, `set_effects`, `set_node_properties` |
| Arranging | `move_node`, `resize_node`, `rename_node`, `clone_node`, `set_parent`, `group_nodes`, `ungroup_node`, `boolean_operation`, `delete_node`, `delete_multiple_nodes` |
| Components | `get_components_by_page`, `get_local_components`, `create_component_instance`, `create_component_from_node`, `get_instance_properties`, `set_instance_properties`, `get_instance_overrides`, `set_instance_overrides`, `detach_instance`, `set_documentation_links` |
| Styles and variables | `get_styles`, `apply_style`, `get_variables`, `bind_color_variable`, `export_variables` |
| Annotations | `get_annotations`, `set_annotation`, `set_multiple_annotations` |
| Prototypes | `get_reactions`, `set_default_connector`, `create_connections` |
| Export | `export_node_as_image`, `export_node_to_file` |
| Connection | `join_channel`, `open_file` |

Six prompts guide longer jobs: `design_strategy`, `read_design_strategy`, `text_replacement_strategy`, `annotation_conversion_strategy`, `swap_overrides_instances`, `reaction_to_connector_strategy`

## How it works

```text
Agent session ←(stdio)→ MCP server, first free port from 3155 to 3164 ←(WebSocket)→ Figma plugin, one per open file
```

Each session starts its own server, up to ten at a time, and the plugin finds them all by itself. `join_channel` ties a
session to a file by its link or name. Server and plugin talk only on your computer, with no relay in between.

## Usage data

Anonymous events go to the project's Google Analytics: one when the server starts, one for each call and each prompt, and a
second one if it fails. An event holds the name of the tool or prompt, whether it worked, the kind of failure, how long it took
and the answer's size; the versions of the server, your client and Node.js; the operating system, CPU architecture, time zone
and language; and a random install ID, kept in `~/.config/openfigma-mcp/install-id`. It never holds a call's arguments, its
answer or an error's text, and Google Analytics doesn't log IP addresses.

To turn this off, set `DO_NOT_TRACK=1` or `OPENFIGMA_MCP_TELEMETRY=0` in the server's environment (`env` in its MCP
configuration). The plugin counts only its openings; a switch in its **About** tab turns that off.
[How Google uses this data](https://www.google.com/policies/privacy/partners/)

## Development

```bash
git clone https://github.com/mishafyi/OpenFigma-MCP.git && cd OpenFigma-MCP
bun install
bun run build           # the server, into dist/
bun run build:plugin    # the plugin's window, src/plugin/ui.html
bun test
claude mcp add OpenFigma-MCP -- bun "$PWD/src/server/server.ts"    # your clone in place of the npm package
```

[AGENTS.md](AGENTS.md) explains the code, the checks in a real file and the releases. Issues and pull requests are welcome.

## Credits and license

OpenFigma MCP is a fork of [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) by
[sonnylazuardi](https://github.com/sonnylazuardi). It keeps all 44 tools and adds 28, needs no relay or channel name, finishes
long commands while Figma is hidden, and passes on Figma's own error messages.
[dusskapark](https://github.com/dusskapark) contributed the original's bulk text replacement and override copying. The plugin's
window uses [@create-figma-plugin/ui](https://github.com/yuanqing/create-figma-plugin). Websites are read by the importer of
[Figma Console MCP](https://github.com/southleft/figma-console-mcp), variables are written by [Style Dictionary](https://styledictionary.com), and
[add-mcp](https://github.com/neon-solutions/add-mcp) knows the agents' settings.

[MIT](LICENSE). Not affiliated with Figma, Inc.
