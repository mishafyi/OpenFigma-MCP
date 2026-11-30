---
name: openfigma
description: Read and edit Figma files with the OpenFigma MCP server and its Figma plugin, from pages, layers and components with their properties to styles, variables, text, auto layout, annotations, prototypes and exports. Use it to build from a Figma design or to change a design in Figma.
---

# OpenFigma

Work in the Figma files you have open, with the OpenFigma MCP server (`OpenFigma-MCP`) and its Figma plugin: read
what a design is made of, edit it, and export it.

## Connect

Installing this skill adds instructions only; it doesn't register the server or the plugin. If the OpenFigma tools
aren't available, add the server to your agent and restart it. In Claude Code:

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

Other clients take the same command in their MCP settings: `"command": "npx", "args": ["-y",
"@mishafyi/openfigma-mcp"]`. The plugin comes from https://github.com/mishafyi/OpenFigma-MCP: in the Figma desktop
app, **Plugins → Development → Import plugin from manifest…**, then `src/plugin/manifest.json` from a clone or ZIP of it.

## Use

- Run the plugin in the file, then call `join_channel` with the file key, the ID after `/design/` in the file's URL.
- Read before editing: `get_document_info`, then `get_selection` or `read_my_design`, then `get_node_info` for what a
  layer is made of.
- A design-system element's documentation link is `component.link` in node info: read that page before writing the
  element's code. The server's instructions name a guide per design-system kit.
- Prefer the batch tools (`set_multiple_text_contents`, `delete_multiple_nodes`, `set_multiple_annotations`) to
  repeated single calls.
