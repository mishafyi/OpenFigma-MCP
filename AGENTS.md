# AGENTS.md

Guidance for coding agents working in this repository.

## Project Overview

OpenFigma MCP: an MCP (Model Context Protocol) server and a Figma plugin that let AI agents read and edit Figma files.
There is no relay: each MCP server listens for the plugin itself.

```
Agent session ←(stdio)→ MCP server on a port from 3155–3164 ←(WebSocket)→ Figma plugin, one per open file
```

## Build & Development Commands

```bash
bun install                      # Install dependencies
bun run build                    # Build MCP server (tsup → dist/)
bun run build:plugin             # Build the plugin's window (src/plugin-ui/ → src/plugin/ui.html)
bun run dev                      # Build in watch mode
bun run start                    # Run built MCP server
bun test                         # Server, plugin folder, usage events, and the plugin window against a real server
bunx tsc --noEmit && bunx tsc -p src/plugin-ui  # Check the types
bun scripts/check-sessions.ts    # Check two servers side by side against a fake plugin
bun scripts/check-design-system.ts <file link> [check name …]  # Check the design-system tools on a real kit file
```

`check-design-system.ts` needs the plugin running in a copy of Apple's iOS and iPadOS 27 kit; it works in a scratch frame
and puts back every link it changes. There is no other test suite besides `bun test`, and no linter.

## Architecture

### MCP Server (`src/server/server.ts`)
Implements MCP via `@modelcontextprotocol/sdk`: 60+ tools and several prompts, over stdio to its agent. On start it
listens on the first free port in `PORTS` (3155–3164), so each agent session has its own server and port. Plugins
connect and announce their file; `join_channel` picks the file by its name, taken from its link, and each command goes
to that file's plugin with a UUID, tracked in `pendingRequests` until the plugin answers on the same connection.
### Figma Plugin (`src/plugin/`)
Runs inside Figma. `code.js` is the plugin main thread, handling the commands through a dispatcher. `ui.html` connects
to every port in the range that answers, sends the file's name (`figma.fileKey` is for private plugins; Figma's
Community doesn't take plugins that expose an MCP server, by its [review
guidelines](https://help.figma.com/hc/en-us/articles/360039958914)), and returns each command's progress, result or
error on the connection it came from. To find servers that start later, it asks a connected server every 2 s which ports
have servers (`list_servers`) and tries the ports itself only while no connected server can answer: Chrome logs each
refused WebSocket in Figma's console, and no code can hide that line. `manifest.json` lists the same ports one by one:
Figma has no wildcard for ports. `code.js` is **not built**: Figma runs it as it is. The window, `ui.html`, is **built**
from `src/plugin-ui/`, and both are committed: change the source, then `bun run build:plugin` (a test fails on a stale
window). It is drawn with `@create-figma-plugin/ui`, Preact components in Figma's own style, on the color variables of
`themeColors`, so it follows Figma's light, dark and FigJam themes: take a part from the library before writing one.
Saving `code.js` or `ui.html` while the plugin runs makes Figma reload it, and it reconnects by itself. `ui.html` also sends
anonymous usage events to the project's GA4 property over the Measurement Protocol (`plugin_open`, `channel_join`,
`command_executed`), with the client ID `code.js` keeps in `figma.clientStorage`. The server sends its own to the same
stream (`src/server/telemetry.ts`: `server_start`, and `tool_call` for every tool, through the `tool` wrapper in
`server.ts`), off with `DO_NOT_TRACK=1` or `OPENFIGMA_MCP_TELEMETRY=0`.

### Kit guides (`kits/`)
One Markdown guide per design-system kit; platform knowledge lives there and in the kit files' documentation links,
never in `src/`. The server finds the folder from its own location (`src/server/` or the built `dist/`), refuses to
start without it (`KitsFolderMissingError`), and names it in its MCP instructions.

### Protocol
- Server → plugin: `{type: "hello", server: "openfigma", name, listsServers: true}` on connect, then
  `{type: "command", id, command, params}`, and `{type: "servers", ports}` in answer to `list_servers`
- Plugin → server: `{type: "file", fileName}` after the hello, then `{type: "progress" | "result" | "error", id, …}`,
  and `{type: "list_servers"}`

## Key Patterns

- **Colors**: Figma uses RGBA 0-1 range. The MCP tools accept 0-1 floats and the filter converts to hex for display.
- **Logging**: All logs go to stderr; stdout carries MCP messages. Dynamic values go in the logger's `fields` argument.
- **Timeouts**: 30 s default per command. A progress update from the plugin resets it to 60 s.
- **Chunking**: Large operations (scanning 100+ nodes) are chunked with progress updates to prevent Figma UI freezing.
- **No timer waits in the plugin**: `code.js` pauses with `yieldToUI()`, a message round trip to `ui.html`, never `setTimeout`.
  Chromium runs chained timers in a hidden Figma window (minimised, ⌘H or fully covered) only once a minute.
- **Zod validation**: All tool parameters are validated with Zod schemas.

## Setup

1. `bun install`
2. `claude mcp add OpenFigma-MCP -- bun <repo>/src/server/server.ts` (`.mcp.json` does the same for a session started
   in this repo). Server names allow only letters, numbers, hyphens and underscores.
3. In Figma: Plugins → Development → Import plugin from manifest… → `src/plugin/manifest.json`
4. Run the plugin in a file, then `join_channel` with the file's link

## Agent Notes

- Call `join_channel` with the file's link or name before any Figma command
- Call `get_document_info` first to understand the design structure
- Use `read_my_design` or `get_selection` before making modifications
- Node info gives an instance's component as `component`, with its documentation link in `component.link`: to read the guideline page of a design-system element, fetch that link with the docs tool for its site
- Batch operations (`set_multiple_text_contents`, `delete_multiple_nodes`, `set_multiple_annotations`) are preferred over repeated single-node calls for performance
- All MCP tool parameters are Zod-validated; invalid inputs return structured errors
- The plugin must be running in the file: Figma starts a plugin only when someone runs it

## Publishing (maintainers)

The public repo, [mishafyi/OpenFigma-MCP](https://github.com/mishafyi/OpenFigma-MCP), has a history of its own: each
push, a release or a docs change, is one commit of the working branch's tree on top of its `main`. The full history
stays in the private mishafyi/OpenFigma-MCP-private (`origin` in the maintainer's checkout).

```bash
PUBLIC=https://github.com/mishafyi/OpenFigma-MCP.git
git fetch "$PUBLIC" main
SHA=$(git commit-tree "HEAD^{tree}" -p FETCH_HEAD -m "<version>: <what this release changes>")
git push "$PUBLIC" "${SHA}:refs/heads/main"      # zsh: keep the braces, or ":r" in ":refs" is read as a modifier
```

A release raises the version in `package.json` (`npm version <version> --no-git-tag-version`) and in both `version`
fields of `server.json`. It goes to npm as `@mishafyi/openfigma-mcp` before the push, so the README's `npx` command works
when it appears; to the MCP Registry as `io.github.mishafyi/openfigma-mcp` after npm, since the registry reads `mcpName`
from the published package; then to GitHub's releases:

```bash
npm publish --userconfig ~/.npmrc-publish   # builds dist/
mcp-publisher login github && mcp-publisher publish
gh release create v<version> -R mishafyi/OpenFigma-MCP --target main --title "<version>" --notes "<what this release changes>"
```

`~/.npmrc-publish` holds the maintainer's npm token that publishes without a 2FA approval (bypass 2FA, read and write on
every package), until npm revokes such tokens in January 2027. Without it, `script -q /dev/null npm publish` prints a
link to approve with 2FA (npm waits for it only in a terminal); the link lasts a few minutes, and opened late it answers
"not found". E401 from `npm whoami --userconfig ~/.npmrc-publish`, or a 404 on the publish's PUT, means the token or the
login has expired. A new version can take a few minutes to install from npm, so the registry step waits until
`npm view @mishafyi/openfigma-mcp version --prefer-online` shows it. `skills/openfigma/SKILL.md` is the skill skills.sh
lists.

Glama (https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP) builds the server's Docker image from the public repo with
the settings on its admin Dockerfile tab: build steps `["pnpm install", "pnpm run build"]`, CMD
`["mcp-proxy", "--", "node", "dist/server.js"]` (the `start` script runs bun, which Glama's image lacks). After a
release, Sync Server on the Repository tab rereads the repo, and the maintainer presses Build & Release on the
Dockerfile tab, which tests and releases the new version.
