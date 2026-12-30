import { afterAll, beforeAll, expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const SERVER = fileURLToPath(new URL("./server.ts", import.meta.url));
const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36";
const FIGMA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Figma/126.13.7 Chrome/156.0.8078.149 Electron/45.8.0 Safari/537.36 FigmaARM";

const transport = new StdioClientTransport({ command: process.execPath, args: [SERVER], env: { OPENFIGMA_MCP_TELEMETRY: "0" }, stderr: "pipe" });
const client = new Client({ name: "connection-test", version: "1.0.0" });
let port = "";

beforeAll(async () => {
  const log = transport.stderr as unknown as AsyncIterable<Buffer>;
  await client.connect(transport);
  for await (const chunk of log) {
    port = /\b31[56]\d\b/.exec(chunk.toString())?.[0] ?? "";
    if (port) break;
  }
}, 20000);
afterAll(() => client.close());

/** The server's first message to a page or app that says it is `userAgent`; null when it lets nobody in */
const greeting = (userAgent: string): Promise<string | null> =>
  new Promise((resolve) => {
    // A web page can send any origin but "null" is what the plugin's window has, and a page in a sandbox has it too
    const socket = new WebSocket(`ws://localhost:${port}`, { headers: { "User-Agent": userAgent, Origin: "null" } } as unknown as string[]);
    socket.onmessage = (event) => (resolve(String(event.data)), socket.close());
    socket.onclose = () => resolve(null);
  });

test("a web page can't pose as the plugin: only the Figma app is let in", async () => {
  expect(await greeting(BROWSER)).toBeNull();
  expect(await greeting(FIGMA)).toContain('"server":"openfigma"');
});

test("the tools that only read say so, and no other", async () => {
  const { tools } = await client.listTools();
  expect(tools.filter((tool) => tool.annotations?.readOnlyHint).map((tool) => tool.name).sort()).toEqual([
    "check_design", "export_node_as_image", "get_annotations", "get_components_by_page", "get_document_info", "get_instance_overrides", "get_instance_properties",
    "get_local_components", "get_node_info", "get_nodes_info", "get_outline", "get_reactions", "get_selection", "get_styles", "get_variables",
    "join_channel", "read_my_design", "scan_nodes_by_types", "scan_text_nodes",
  ]);
});
