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
bun test                         # Server, setup and doctor, the plugin's code and window against stand-ins, and a page read in Chrome
bunx tsc --noEmit && bunx tsc -p src/plugin-ui  # Check the types
bun scripts/check-sessions.ts    # Check two servers side by side against a fake plugin
bun scripts/check-design-system.ts <file link> [check name …]  # Check the design-system tools on a real kit file
```

`check-design-system.ts` needs the plugin running in a copy of Apple's iOS and iPadOS 27 kit; it works in a scratch frame
and puts back every link it changes. There is no other test suite besides `bun test`, and no linter.
Its servers and its window meet on other ports (`src/server/test-ports.ts`), away from the sessions and the plugin on the computer.

## Architecture

### MCP Server (`src/server/server.ts`)
Implements MCP via `@modelcontextprotocol/sdk`: 72 tools and six prompts, over stdio to its agent. At the first call that
needs Figma it listens on the first free port in `PORTS` (3155–3164, `src/ports.ts`), so each session that uses Figma has a
port of its own, and the others take none. Plugins connect and announce their file; `join_channel` picks the file by its
name, taken from its link, and each command goes to that file's plugin with a UUID, tracked in `pendingRequests` until the
plugin answers on the same connection. Only the Figma app may connect (`isFigma`, by its user agent), as any web page on the
computer reaches the port too.

What is more than a command to the plugin has a file of its own beside it: `outline.ts` (`get_outline`: get_node_info's answer,
one line per layer), `check.ts` (`check_design`'s words; the check itself is `checkDesign` in `code.js`), `variables.ts`
(`export_variables`, by Style Dictionary), `website.ts` (`import_website`, by the importer in figma-console-mcp, which draws
through `run_script`), `setup.ts` and `doctor.ts` (the commands of these names; agents' settings by add-mcp). The last four load
when they are needed: tsup puts each, with the packages it uses, into a file of its own, and `scripts/notices.ts` writes these
packages' licenses to `dist/THIRD-PARTY-NOTICES.txt`. They are development dependencies for that reason: the package installs
four small ones.

`setup` writes Figma's `settings.json` (`localFileExtensions`), which Figma documents nowhere: it holds the plugins in
development, and Figma writes it when it quits, so it has to be closed. What Figma does with its own import is what
`addPlugin` writes; check it again when an entry stops working.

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
`relaunchButtons` and `setRelaunchData` on the document put **Start OpenFigma MCP** on the right of a design file while nothing is
selected, Figma's one way to start a plugin in development without its menu. It is saved in the file; FigJam has none for a document.
Saving `code.js` or `ui.html` while the plugin runs makes Figma reload it, and it reconnects by itself. Users run it from
`~/OpenFigma plugin`, where `openfigma-mcp plugin` saves it; each server brings an older folder up to date as it starts
(`updateSavedPlugin`, by the folder's `version` file), so a fix in `code.js` reaches them with the server. `ui.html` also sends
one anonymous `plugin_open` to the project's GA4 property over the Measurement Protocol, with the client ID `code.js` keeps
in `figma.clientStorage`; a switch in the About tab turns it off. The server sends its own events to the same stream
(`src/server/telemetry.ts`: `server_start`; `tool_call` for every call, from the `tool` wrapper in `server.ts`, or from the
transport when the SDK refuses the call before a tool runs; `prompt_get`; `tool_failed`), off with `DO_NOT_TRACK=1` or `OPENFIGMA_MCP_TELEMETRY=0`; the maintainer's are marked with
`OPENFIGMA_MCP_TELEMETRY=internal`: Google Analytics keeps them, named "Internal Traffic", as the property's filter stays in testing.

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
- **Reading writes nothing**: never paint a layer to show that it is being read. A write to `fills` or `strokes` cuts off its
  color style and makes an override in an instance, also when the old value is put back.
- **What Figma says a text renders** (`absoluteRenderBounds`) counts its shadow in and leaves out what a frame cuts off.
- **Menus**: Figma renews its menu bar only in front, so `open_file` waits there until the plugin's item has stayed (`menu.ts`): a file
  that opens shows the last one's menu first. The item is looked up by the plugin's name alone, as Figma translates "Development" and, in
  Japanese and Korean, "Plugins" (the language is the account's: a change in `settings.json` is undone at the start). What the user types
  while Figma is in front lands in the design and can keep the plugin from starting, so `open_file` first waits until nobody types. A second click while the plugin starts leaves Figma unable to start it in that file
  until its tab is closed ("Cannot create two CppVm objects at the same time", in Figma's plugin console).
- **Node 18** is the oldest that runs this: it has no global `crypto`. Try a build with it, all of `bun test` runs on Bun.
- **Zod validation**: All tool parameters are validated with Zod schemas.

## Setup

1. `bun install`
2. `claude mcp add OpenFigma-MCP -- bun <repo>/src/server/server.ts` (`.mcp.json` does the same for a session started
   in this repo). Server names allow only letters, numbers, hyphens and underscores.
3. In Figma: Plugins → Development → Import plugin from manifest… → `src/plugin/manifest.json`
4. Run the plugin in a file, then `join_channel` with the file's link

## Agent Notes

- Call `join_channel` with the file's link or name before any Figma command
- Call `get_document_info` first to understand the design structure, then `get_outline` for a screen
- Use `read_my_design` or `get_selection` before making modifications
- Node info gives an instance's component as `component`, with its documentation link in `component.link`: to read the guideline page of a design-system element, fetch that link with the docs tool for its site
- Batch operations (`set_multiple_text_contents`, `delete_multiple_nodes`, `set_multiple_annotations`) are preferred over repeated single-node calls for performance
- All MCP tool parameters are Zod-validated; invalid inputs return structured errors
- The plugin must be running in the file: Figma starts a plugin only when someone runs it

## Pictures

`assets/banner.html` is the README's banner and GitHub's social preview (Settings › Social preview), `assets/plugin-window.html` the
plugin's real window with stand-in sessions, light and dark. The command that renders each is in its first lines. After a change to
`src/plugin-ui/`, render both again.

`assets/setup.gif` is the setup film of the READMEs: recorded and cut with [OpenScreen](https://github.com/getopenscreen/openscreen), then set
with Remotion in a window under titles in the banner's type. The GIF comes from the MP4 by ffmpeg with one palette for the whole film
(`palettegen=stats_mode=full`, `paletteuse=dither=bayer:bayer_scale=5`): in OpenScreen's own GIF photos turn violet. Record it again when the
menu, the button or what `setup` prints changes.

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

A release raises the version with `npm version <version> --no-git-tag-version`, which writes it into `server.json` and the plugin
files too. Once that is on the public `main`, a GitHub release publishes it: `publish-npm.yml` runs the tests
and puts `@mishafyi/openfigma-mcp` on npm, `publish-mcp.yml` waits for npm and puts `io.github.mishafyi/openfigma-mcp` on
the MCP Registry. GitHub
vouches for the maintainer both times (npmjs.com › the package › Settings › Trusted Publisher), so no token is kept.

```bash
gh release create v<version> -R mishafyi/OpenFigma-MCP --target main --title "<version>" --notes "<what this release changes>"
gh run list -R mishafyi/OpenFigma-MCP --limit 4   # both jobs; `gh workflow run publish-npm.yml -R …` runs one again
```

npm takes minutes to process an upload: try the new version with `npx` only once its file on registry.npmjs.org answers.

The workflows name each action by its commit, with the version behind it, so nobody can swap the code that publishes. Nothing
updates them by itself: at a release, compare with `gh release view --repo actions/checkout --json tagName` (and `actions/setup-node`, `oven-sh/setup-bun`, `sigstore/cosign-installer`),
and take a newer version's commit from `gh api repos/<action>/commits/<tag> --jq .sha`.

`agent-plugin/` is what the plugin stores of coding agents take: Claude's directory, Codex, Grok Build and Antigravity read the folder,
`.claude-plugin/marketplace.json` lets Claude Code install it from this repo in one line, and Gemini CLI's gallery reads
`gemini-extension.json`. `scripts/agent-plugin.ts` writes all of it but the folder's README from `package.json`, the skill and the logo;
`npm version` runs it, and a test fails when something is stale. Check with `claude plugin validate ./agent-plugin`,
`agy plugin validate --strict ./agent-plugin`, `gemini extensions validate .` and, with `CODEX_HOME` set to an empty folder,
`codex plugin marketplace add .`, `codex plugin add openfigma@openfigma-mcp` and `codex mcp list`.

`skills/openfigma/SKILL.md` is the skill skills.sh lists.

Glama (https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP) builds the server's Docker image from the public repo with
the settings on its admin Dockerfile tab: build steps `["pnpm install", "pnpm run build"]`, CMD
`["mcp-proxy", "--", "node", "dist/server.js"]` (the `start` script runs bun, which Glama's image lacks). After a
release, Sync Server on the Repository tab rereads the repo, and the maintainer presses Build & Release on the
Dockerfile tab, which tests and releases the new version.
