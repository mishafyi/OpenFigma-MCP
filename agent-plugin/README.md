# OpenFigma

Your agent works in the Figma files you have open in the Figma desktop app. It builds code from a design, draws whole screens, brings in
websites as editable layers, and changes texts, styles, variables, components and prototypes. It needs no API key, and Figma's free plan
is enough. Figma's own MCP server works only in the [30 apps of its catalog](https://www.figma.com/mcp-catalog/) and gives the free plan
[20 calls a month](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/); this one has no such limit.

In Claude Code: `/plugin install openfigma --marketplace mishafyi/OpenFigma-MCP`

In Codex: `codex plugin marketplace add mishafyi/OpenFigma-MCP`, then `codex plugin add openfigma@openfigma-mcp`

## Once, before the first use

1. Quit Figma and run `npx -y @mishafyi/openfigma-mcp plugin`. It puts the plugin into the Figma desktop app, from the folder
   `OpenFigma plugin` in your home folder, and it stays up to date by itself.
2. Run it in a file with **Plugins → Development → OpenFigma MCP**, and give your agent the file's link.

## What it runs and sends

- It starts the MCP server [`@mishafyi/openfigma-mcp`](https://www.npmjs.com/package/@mishafyi/openfigma-mcp) from npm. Node.js 18 or
  later is needed. The server accepts connections from the Figma app on your computer, and from nowhere else.
- What it reads in a design goes to your agent only. A website you bring in opens in the Chrome, Edge or Brave on your computer.
- Anonymous usage events go to the project's Google Analytics: which tool ran, whether it worked and how long it took, with the
  versions of the server, your client and Node.js. Never what you asked or got. To turn them off, set `DO_NOT_TRACK=1`.

Every tool, the source and the license: https://github.com/mishafyi/OpenFigma-MCP
