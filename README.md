<div align="center">

**English** · [日本語](README-ja.md) · [한국어](README-ko.md) · [简体中文](README-zh-CN.md)

# OpenFigma MCP

### Claude Code, Cursor or any AI agent reads and edits your Figma files, with no monthly limit.

[![npm](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MIT](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

<img src="https://raw.githubusercontent.com/mishafyi/OpenFigma-MCP/main/assets/banner.png" alt="An agent is asked for three app screens, and OpenFigma MCP draws them in Figma, with its plugin open" width="1200" />

</div>

A plugin for the Figma desktop app and a server for your agent. No API key, and Figma's free plan is enough. Figma's own server takes
only the [30 apps of its catalog](https://www.figma.com/mcp-catalog/), with [20 calls a month](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/) on the free plan.

## Quick start

<img src="https://raw.githubusercontent.com/mishafyi/OpenFigma-MCP/main/assets/setup.gif" alt="A 20-second film of the setup: one command, the plugin started from Figma's menu, three app screens drawn by an agent, and the button that starts the plugin next time" width="800" />

1. **Set it up.** Quit Figma, then:

   ```bash
   npx -y @mishafyi/openfigma-mcp setup
   ```

   This puts the plugin into Figma and the server into your coding agents.

2. **Start the plugin** in your file: the Figma logo, then **Plugins → Development → OpenFigma MCP**. Next time you open
   the file, press **Start OpenFigma MCP** on the right, with nothing selected.

3. **Ask your agent**, with the file's link:

   ```text
   Draw a settings screen with the components of https://www.figma.com/design/…
   Switch every button on this page to its Secondary variant.
   Draw https://example.com in this file, as a desktop and as a phone page.
   Write this file's variables to src/tokens.css.
   ```

Something missing? `npx -y @mishafyi/openfigma-mcp doctor` finds it and says how to repair it.

## What your agent can do

- **Read** a whole screen in a few KB: components, styles and variables by name, auto layout, text
- **Draw** a whole screen in one call, and check its own drawing for cut or overlapping text
- **Bring in a website**, your localhost too, as editable layers with auto layout, at up to four widths
- **Edit** fills, gradients, effects (Liquid Glass too), auto layout, component properties, and text in bulk
- **Follow a design system**, with guides to Apple's iOS 27 kit, [Google's Material 3 kit](https://www.figma.com/community/file/1035203688168086460) and [Obra's shadcn/ui kit](https://www.figma.com/community/file/1514746685758799870)
- **Turn variables into code**: CSS, a Tailwind theme, Swift, or design tokens, with every mode
- **Annotate and export**: annotations, prototype links as connector lines, PNG, JPG, SVG and PDF
- **Work in several files at once**, one per session

<details>
<summary><b>All 72 tools</b></summary>

Your agent gets each one's description from the server.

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

</details>

<details>
<summary><b>Set it up by hand</b></summary>

`npx -y @mishafyi/openfigma-mcp setup claude-code` sets up one agent alone.

**The plugin**: quit Figma, then `npx -y @mishafyi/openfigma-mcp plugin` puts it there. From then on the server updates it. While Figma is
open, the command only saves it in the folder `OpenFigma plugin` in your home folder: in a file in the Figma desktop app, choose
**Plugins → Development → Import plugin from manifest…** and pick `manifest.json` in that folder.

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=OpenFigma-MCP&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtaXNoYWZ5aS9vcGVuZmlnbWEtbWNwIl19)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-VS_Code?style=flat-square&label=Install%20Server&color=0098FF)](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522OpenFigma-MCP%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540mishafyi%252Fopenfigma-mcp%2522%255D%257D)

In Claude Code, run `claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp`. Any client with a configuration file takes this:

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

`npx skills add mishafyi/OpenFigma-MCP` adds a skill with the tools' best use.

</details>

<details>
<summary><b>How it works</b></summary>

```text
Agent session ←(stdio)→ MCP server, first free port from 3155 to 3164 ←(WebSocket)→ Figma plugin, one per open file
```

Each session starts its own server, which takes a port at its first call to Figma. So you can have any number of sessions
open, and ten of them can use Figma at a time. The plugin finds them by itself, and `join_channel` ties a session to a file
by its link or name. Server and plugin talk only on your computer, with no relay in between.

A plugin stops when its file closes. On a Mac your agent can start it again with `open_file`, once you allow its app in System
Settings › Privacy & Security › Accessibility (System & App Protection Override since macOS 27.3).

</details>

<details>
<summary><b>Development</b></summary>

```bash
git clone https://github.com/mishafyi/OpenFigma-MCP.git && cd OpenFigma-MCP
bun install
bun run build           # the server, into dist/
bun run build:plugin    # the plugin's window, src/plugin/ui.html
bun test
claude mcp add OpenFigma-MCP -- bun "$PWD/src/server/server.ts"    # your clone in place of the npm package
```

[AGENTS.md](AGENTS.md) explains the code, the checks in a real file and the releases. Issues and pull requests are welcome.

</details>

## Usage data

Anonymous events go to the project's Google Analytics: which tool ran, how it went, and the versions and system it ran on. Never what
you asked or what came back. `DO_NOT_TRACK=1` in the server's environment turns this off. [Everything an event holds](USAGE-DATA.md)

## Credits and license

OpenFigma MCP is a fork of [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) by
[sonnylazuardi](https://github.com/sonnylazuardi). It keeps all 44 tools and adds 28, needs no relay or channel name, finishes
long commands while Figma is hidden, and passes on Figma's own error messages.
[dusskapark](https://github.com/dusskapark) contributed the original's bulk text replacement and override copying. The plugin's
window uses [@create-figma-plugin/ui](https://github.com/yuanqing/create-figma-plugin). Websites are read by the importer of
[Figma Console MCP](https://github.com/southleft/figma-console-mcp), variables are written by [Style Dictionary](https://styledictionary.com), and
[add-mcp](https://github.com/neon-solutions/add-mcp) knows the agents' settings.

[MIT](LICENSE). Not affiliated with Figma, Inc.

**Works well with**: [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP), which reads Apple's guidelines and API docs, and [OpenDesign MCP](https://github.com/mishafyi/OpenDesign-MCP), which finds ready-made components.
