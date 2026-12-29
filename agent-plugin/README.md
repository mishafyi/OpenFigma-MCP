# OpenFigma

Your agent works in the Figma files you have open in the Figma desktop app. It builds code from a design, draws whole screens, and
changes texts, styles, variables, components and prototypes. It needs no API key, and Figma's free plan is enough.

In Claude Code: `/plugin install openfigma --marketplace mishafyi/OpenFigma-MCP`

## Once, before the first use

1. Save the Figma plugin: `npx -y @mishafyi/openfigma-mcp plugin`. It goes into the folder `OpenFigma plugin` in your home folder
   and stays up to date by itself.
2. In the Figma desktop app, open a file, choose **Plugins → Development → Import plugin from manifest…** and pick `manifest.json`
   in that folder.
3. Run it with **Plugins → Development → OpenFigma MCP**, and give your agent the file's link.

## What it runs and sends

- It starts the MCP server [`@mishafyi/openfigma-mcp`](https://www.npmjs.com/package/@mishafyi/openfigma-mcp) from npm. Node.js 18 or
  later is needed. The server accepts connections from the Figma app on your computer, and from nowhere else.
- What it reads in a design goes to your agent only.
- Anonymous usage events go to the project's Google Analytics: which tool ran, whether it worked and how long it took, with the
  versions of the server, your client and Node.js. Never what you asked or got. To turn them off, set `DO_NOT_TRACK=1`.

Every tool, the source and the license: https://github.com/mishafyi/OpenFigma-MCP
