<div align="center">

**English** · [日本語](README-ja.md) · [한국어](README-ko.md) · [简体中文](README-zh-CN.md)

# OpenFigma MCP

### Let Claude Code, Cursor or any AI agent read and edit your Figma designs.

**Building an app from a Figma design? Let your agent read the file itself, and edit it with you.**

[![npm version](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![MCP tools](https://img.shields.io/badge/MCP-68_tools-5c4ee5?style=flat-square)](#️-available-tools)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-0d1117?style=flat-square)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.mishafyi/openfigma-mcp)
[![skills.sh](https://skills.sh/b/mishafyi/openfigma-mcp?style=flat-square)](https://skills.sh/mishafyi/openfigma-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-0d1117?style=flat-square)](https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP)
[![Figma plugin](https://img.shields.io/badge/Figma-desktop_plugin-a259ff?style=flat-square&logo=figma&logoColor=white)](#-quick-start)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

[Quick Start](#-quick-start) · [What's New](#-whats-new) · [Installation](#-installation) · [Usage](#-usage-examples) · [Tools](#️-available-tools) · [Architecture](#️-architecture) · [Development](#-development)

<code>npx -y @mishafyi/openfigma-mcp</code>

<br />

<img src="assets/banner.png" alt="OpenFigma MCP: reads and edits Figma files, a session per file with no relay, design-system guides built in" width="1200" />

</div>

---

Ask your agent to code a screen from a frame, list a page's components or replace the text in a frame: it reads the
Figma file itself and edits it with you, through a plugin in the Figma desktop app. It works on Figma and FigJam files:
layers, components and their properties, styles and variables, text, auto layout, annotations, prototype reactions and
exports as images.

OpenFigma MCP is a fork of [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) by
[sonnylazuardi](https://github.com/sonnylazuardi), with no relay to run, a session per file, 24 more tools and
design-system guides.

## 🚀 Quick Start

### Claude Code

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

Other clients: [Installation](#-installation).

### Figma

```bash
npx -y @mishafyi/openfigma-mcp plugin
```

This saves the plugin in `OpenFigma plugin` in your home folder. Run it again to update the plugin.

1. In the Figma desktop app, open a file, then **Plugins → Development → Import plugin from manifest…**, and pick
   `manifest.json` in that folder.
2. Run **Plugins → Development → OpenFigma MCP**. Its window lists the sessions it's connected to.

Figma starts a plugin only when someone runs it: run it again after reopening the file. On a Mac your agent can do that
itself with `open_file`, once macOS lets the app it runs in click Figma's menu (System Settings › Privacy & Security ›
Accessibility).

### Cursor · VS Code

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=OpenFigma-MCP&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtaXNoYWZ5aS9vcGVuZmlnbWEtbWNwIl19)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-VS_Code?style=flat-square&label=Install%20Server&color=0098FF)](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522OpenFigma-MCP%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540mishafyi%252Fopenfigma-mcp%2522%255D%257D)

### Ask your agent

```text
List the components on the Buttons page of https://www.figma.com/design/…
```

Paste the link of the file the plugin runs in; its name works too.

## 🆕 What's New

OpenFigma MCP keeps all 44 tools of Talk to Figma MCP, changes how sessions reach Figma, adds 24 tools and
design-system guides, and fixes commands that timed out, failed without saying so or left layers behind.

### 🔌 No relay, a session per file

Talk to Figma MCP needs a WebSocket relay started by hand (`bun socket`) and a channel name copied from the plugin into
the session. In OpenFigma each MCP server listens for the plugin itself, on the first free port from 3155 to 3164, and
the plugin connects to every session on its own. A session picks its file with `join_channel` and the file's link: its
commands go only to that file and the answers come back only to that session, so several sessions can work in several
files at once.

A session that starts later is found through one already connected, which lists the ports that have servers, so the
plugin doesn't keep trying empty ports and Figma's console stays free of failed connections.

### 🎨 Design-system aware

- Node info says what a layer is made of: an instance's main component, component set, property values, description
  and documentation link; style names; text styles per range; bound variables by name; auto layout without Figma's
  defaults, and Figma's inferred auto layout for frames without it.
- `get_components_by_page` lists each page's component sets and loose components with their descriptions and
  documentation links; `set_documentation_links` sets or clears links in one batch.
- `kits/` holds a guide per design-system kit, and the server's instructions point every session to it.
  `kits/ios-ipados-27.md` says how Apple's iOS and iPadOS 27 kit becomes SwiftUI; each kit element links to its page
  in Apple's Human Interface Guidelines, which [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP)
  reads.

### 🧰 24 more tools

| Area | Tools |
|------|-------|
| Pages | `create_page`, `set_current_page` |
| Shapes and vectors | `create_ellipse`, `create_svg`, `create_slice`, `boolean_operation`, `group_nodes`, `ungroup_node` |
| Styling | `set_gradient_fill`, `set_effects` (Liquid Glass included), `set_node_properties`, `set_text_style`, `apply_style`, `bind_color_variable`, `get_variables` |
| Components | `get_components_by_page`, `set_documentation_links`, `get_instance_properties`, `set_instance_properties`, `detach_instance`, `create_component_from_node` |
| Export | `export_node_to_file` |
| Whole screens | `run_script` |
| Connection | `open_file` (macOS) |

### 🛠️ Fixes

- Long commands finish while Figma is hidden: the plugin pauses with a message round trip instead of timers, which
  Chromium runs once a minute in a hidden window. A 47-page component listing that timed out takes 214 ms.
- Progress from `get_reactions`, `scan_nodes_by_types`, `delete_multiple_nodes` and `create_connections` reaches the
  session, so long runs don't time out at 30 seconds.
- Errors come back as Figma's own messages, such as a font it can't load, and as tool errors, so the agent sees what
  failed.
- A create tool that fails leaves nothing behind, such as an empty text layer when its font can't load.
- A colour with alpha 0 stays transparent.

## ✨ Features

- 📄 **Read designs**: the document, its pages, the selection and any node with what it's made of
- 🧩 **Components**: instances, variants and properties, overrides copied between instances, documentation links
- ✏️ **Create**: frames, sections, shapes, text in any installed font, SVG as vectors, slices and pages
- 🎨 **Style**: solid and gradient fills, images, strokes, corner radii, effects with Liquid Glass, local styles and
  colour variables
- 📐 **Auto layout**: direction and wrap, padding, alignment, sizing and spacing
- 🔤 **Text**: list a frame's text, replace it in bulk and restyle it, inside instances too
- 📝 **Annotations**: Figma's native annotations, read and written in bulk
- 🔀 **Prototypes**: read reactions and draw them as connector lines
- 🖼️ **Export**: PNG, JPG, SVG or PDF, into the conversation or to a file
- 📚 **Design-system guides**: one per kit, named in every session's instructions

## 📦 Installation

Each client runs the server from npm with `npx`, on Node.js 18 or later.

<details>
<summary><strong>📱 Claude Code</strong></summary>

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

Claude Code's server names allow only letters, numbers, hyphens and underscores, hence `OpenFigma-MCP`.

[📖 Claude Code MCP docs](https://docs.anthropic.com/en/docs/claude-code/mcp)

</details>

<details>
<summary><strong>🖥️ Claude Desktop</strong></summary>

Add to `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or
`%APPDATA%\Claude\claude_desktop_config.json` (Windows):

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

Add to `~/.cursor/mcp.json`:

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

[📖 Cursor MCP docs](https://docs.cursor.com/context/mcp)

</details>

<details>
<summary><strong>🔷 VS Code</strong></summary>

Add to `.mcp.json` at the root of your workspace, VS Code's portable format:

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

[📖 VS Code MCP docs](https://code.visualstudio.com/docs/copilot/chat/mcp-servers)

</details>

<details>
<summary><strong>⚡ Zed</strong></summary>

Add to your Zed `settings.json`:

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

[📖 Zed MCP docs](https://zed.dev/docs/ai/mcp)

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

## 💬 Usage Examples

### 📄 Reading
```
"Describe the selected frame: its layout, styles and components"
"List the components on each page with their documentation links"
"Which colour variables does this file define, in light and dark?"
```

### ✏️ Creating and editing
```
"Create a 390×844 frame named Home with vertical auto layout and 16 px padding"
"Draw this SVG icon inside the selected frame"
"Give the card a drop shadow and a 12 px corner radius"
```

### 🧩 Components
```
"Switch every button on this page to its Secondary variant"
"Copy the overrides of the selected card onto the other cards"
"Link each component on the Toggles page to its guideline page"
```

### 🔤 Text and annotations
```
"Replace the placeholder text on this screen with real copy"
"Turn the numbered notes beside this screen into Figma annotations"
```

### 🔀 Prototypes and export
```
"Draw this page's prototype flows as connector lines"
"Export the selected frame as a PNG at 2x"
```

## 🛠️ Available Tools

### 📄 Document and selection

| Tool | What it does |
|------|--------------|
| `get_document_info` | Every page of the document, and the current page's top-level nodes |
| `set_current_page` | Switches Figma to a page, by its ID or name, and gets its top-level nodes |
| `get_selection` | The selected nodes: ID, name, type and visibility |
| `read_my_design` | Each selected node's details, as `get_node_info` gives them |
| `get_node_info` | A node and its subtree as Figma's REST JSON, trimmed, with what it's made of: `component` (an instance's main component, component set, property values, description and documentation link), `styles`, `textStyles` per range, `variables` by name, `layout` and `inferredLayout` without Figma's defaults; a hidden layer has `visible: false` |
| `get_nodes_info` | `get_node_info` for several nodes; IDs that aren't found are left out |
| `set_focus` | Selects a node and scrolls the viewport to it |
| `set_selections` | Selects nodes and scrolls the viewport to them |

### ✏️ Creating elements

| Tool | What it does |
|------|--------------|
| `create_frame` | A frame, optionally with a fill, a stroke and auto layout |
| `create_rectangle` | A rectangle |
| `create_ellipse` | An ellipse, circle, ring (stroke without fill) or arc |
| `create_text` | A text node in any installed font (`fontFamily`, `fontStyle`; Inter when unset), with alignment, fixed width, line height and letter spacing |
| `create_svg` | Vector layers from SVG markup, like Figma's SVG import: lines, arrows, paths, icons |
| `create_section` | A section to group related content on the canvas |
| `create_slice` | An export region over whatever lies under it, for `export_node_to_file` |
| `create_page` | A page (a Starter-plan file is limited to 3) |

### 🔤 Text

| Tool | What it does |
|------|--------------|
| `scan_text_nodes` | The text nodes inside a node: text, font, position, size and layer path |
| `set_text_content` | Replaces a text node's text |
| `set_multiple_text_contents` | Sets the text of several text nodes, five at a time |
| `set_text_style` | Changes a text node's font, size, alignment, line height, letter spacing or sizing, inside an instance too |

### 📐 Auto layout and spacing

| Tool | What it does |
|------|--------------|
| `set_layout_mode` | A frame's auto layout direction (`NONE`, `HORIZONTAL`, `VERTICAL`) and wrap |
| `set_padding` | An auto-layout frame's padding |
| `set_axis_align` | An auto-layout frame's primary and counter axis alignment |
| `set_layout_sizing` | An auto-layout frame's horizontal and vertical sizing (`FIXED`, `HUG`, `FILL`) |
| `set_item_spacing` | The spacing between an auto-layout frame's children, and between wrapped rows |

### 🎨 Styling

| Tool | What it does |
|------|--------------|
| `set_fill_color` | Replaces a node's fills with one solid colour (RGBA, 0–1) |
| `set_stroke_color` | Replaces a node's strokes with one solid colour, and sets the weight (1 when unset) |
| `set_gradient_fill` | Replaces a node's fills with a linear, radial, angular or diamond gradient |
| `set_image_fill` | Fills a node with an image from a file path, a URL or base64 data (`FILL`, `FIT`, `CROP` or `TILE`) |
| `set_corner_radius` | A node's corner radius, on all corners or the chosen ones |
| `set_effects` | Replaces a node's effects with drop or inner shadows, layer or background blur, or Liquid Glass |
| `set_node_properties` | A node's opacity, visibility, rotation, blend mode, clipping, lock, stroke alignment, dashes or corner smoothing |

### 🗂️ Layout and organization

| Tool | What it does |
|------|--------------|
| `move_node` | Sets a node's position, relative to its parent |
| `resize_node` | Resizes a node |
| `set_parent` | Moves a node into another parent (a section, frame or group), keeping its position on the canvas unless `x` and `y` are given |
| `clone_node` | Duplicates a node into the same parent, on top of its siblings |
| `rename_node` | Renames a node |
| `group_nodes` / `ungroup_node` | Groups nodes, or ungroups a group or frame keeping its children |
| `boolean_operation` | Combines shapes with union, subtract, intersect or exclude |
| `delete_node` / `delete_multiple_nodes` | Deletes one node, or several |

### 🧩 Components, styles and variables

| Tool | What it does |
|------|--------------|
| `get_components_by_page` | Each page's component sets and the components outside sets, with their descriptions and documentation links; variants only when they have a description or link of their own |
| `get_local_components` | Every local component: ID, name and key |
| `set_documentation_links` | Sets or clears the documentation links of components, component sets, variants and styles, in one batch, with a result per item |
| `create_component_instance` | An instance of a local component, by ID, or a published one, by key |
| `get_instance_properties` / `set_instance_properties` | An instance's variants and its boolean, text and instance-swap properties, with every allowed value |
| `get_instance_overrides` | An instance's overrides |
| `set_instance_overrides` | Copies a source instance's overrides onto target instances, switching each to the source's main component |
| `detach_instance` | Detaches an instance into a plain frame, and any instances it sits in |
| `create_component_from_node` | Turns a node into a component |
| `get_styles` | The document's local colour, text, effect and grid styles |
| `apply_style` | Applies a local fill, stroke, text or effect style |
| `get_variables` | The local variables by collection, with each one's value in every mode |
| `bind_color_variable` | Binds a fill or stroke colour to a local colour variable, by ID or name |

### 📝 Annotations

| Tool | What it does |
|------|--------------|
| `get_annotations` | The annotations on a node and its descendants |
| `set_annotation` | Sets a node's annotation, in Markdown, replacing any it has |
| `set_multiple_annotations` | Annotates several nodes; each annotation replaces those on its node |
| `scan_nodes_by_types` | A node's descendants of the given types, with their bounding boxes |

### 🔀 Prototyping and connections

| Tool | What it does |
|------|--------------|
| `get_reactions` | The prototype reactions (interactions) of nodes |
| `set_default_connector` | Chooses the connector `create_connections` copies |
| `create_connections` | Connects pairs of nodes with copies of the default connector, each with optional text |

### 🖼️ Export

| Tool | What it does |
|------|--------------|
| `export_node_as_image` | Exports a node (PNG, JPG, SVG or PDF) and returns the image in the conversation |
| `export_node_to_file` | Exports a node or slice to a file on disk, keeping the image out of the conversation |

### ⚡ Scripts

| Tool | What it does |
|------|--------------|
| `run_script` | Runs a script with Figma's Plugin API in one call: draws a whole screen, lays out up to 50 local images, or reads just the fields it needs of many layers. What a script did before it failed stays |

### 🔌 Connection

| Tool | What it does |
|------|--------------|
| `join_channel` | Chooses the file to work on, by its link or name, and waits up to 10 seconds for its plugin to connect |
| `open_file` | macOS: opens the file in the Figma app, starts the plugin in it and works on it |

### 💡 Prompts

| Prompt | Guides the agent through |
|--------|--------------------------|
| `design_strategy` | Working with Figma designs |
| `read_design_strategy` | Reading Figma designs |
| `text_replacement_strategy` | Replacing text across a design |
| `annotation_conversion_strategy` | Turning annotations drawn as layers into Figma's native ones |
| `swap_overrides_instances` | Copying overrides between instances |
| `reaction_to_connector_strategy` | Drawing prototype reactions as connector lines with `get_reactions` and `create_connections` |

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

### 🔌 How sessions reach Figma

- Each MCP server, one per agent session, listens on the first free port from 3155 to 3164.
- The plugin connects to every server that answers and tells it the file's name, which the file's link ends
  with. To find sessions that start later, it asks a connected server every 2 seconds which ports have servers.
- `join_channel` picks the file by that name. Two open files of one name are never guessed between. A session's commands go only to that file's plugin, and the answers come back only to
  that session.
- A command waits 30 seconds for its answer, and 60 seconds after each progress update. Long commands work in chunks
  and report progress, so Figma's window keeps responding.

### 📊 Usage analytics

The plugin counts its openings: one anonymous `plugin_open` event each, sent to the project's Google Analytics 4
property over the Measurement Protocol, with nothing about the file or the work in it. A switch in its **About** tab turns
the count off. The Measurement ID and API secret are at the top of
`src/plugin-ui/analytics.ts`; the secret only lets its holder send events, not read or change the property.

The MCP server sends its own events to the same property: `server_start` once a client has connected, `tool_call` for each
call and `prompt_get` for each prompt asked for, with the tool's or prompt's name, whether it succeeded, how long it took,
the answer's size and, for a failure, its kind, such as "font_missing" (never the message); a failure is sent a second time
as `tool_failed`. Each event carries the server's version, the MCP client's name and version, the OS, the CPU architecture,
the Node.js version, and the system's time zone and language. A random install ID, kept in `~/.config/openfigma-mcp/install-id` (under
`$XDG_CONFIG_HOME` when it's set), tells returning installs apart. A call's arguments and answers are never sent, and
Google Analytics doesn't log IP addresses. To turn the server's events off, set `DO_NOT_TRACK=1` or
`OPENFIGMA_MCP_TELEMETRY=0` in its environment (the `env` of its MCP config entry). How Google uses this data:
[google.com/policies/privacy/partners](https://www.google.com/policies/privacy/partners/).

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

`check-design-system.ts` needs the plugin running in a copy of Apple's iOS and iPadOS 27 kit; it works in a scratch
frame and puts back every link it changes.

Figma runs `src/plugin/code.js` as it is and `ui.html` as `bun run build:plugin` builds it from `src/plugin-ui/`, and
reloads the plugin when either is saved while it runs. After changing the server, reconnect it in your MCP client (`/mcp`
in Claude Code).

## 🙏 Credits

OpenFigma MCP builds on [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp) by
[sonnylazuardi](https://github.com/sonnylazuardi), published by [Grab](https://github.com/grab), whose plugin, tools
and prompts it started from. [dusskapark](https://github.com/dusskapark) contributed its bulk text replacement
([demo](https://www.youtube.com/watch?v=j05gGT3xfCs)) and instance override propagation
([demo](https://youtu.be/uvuT8LByroI)). The plugin's window is drawn with
[@create-figma-plugin/ui](https://github.com/yuanqing/create-figma-plugin), Yuan Qing Lim's components in Figma's own
style.

## 🤝 Contributing

Contributions are welcome:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

## 📄 License

MIT License, as the original project: see [LICENSE](LICENSE).

## ⚠️ Disclaimer

This project is not affiliated with or endorsed by Figma, Inc.
