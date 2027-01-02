import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { PORTS } from "../ports.js";
import { FIGMA, portIn, SERVER } from "./fake-figma.js";

const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36";

const transport = new StdioClientTransport({ command: process.execPath, args: SERVER, env: { OPENFIGMA_MCP_TELEMETRY: "0" }, stderr: "pipe" });
const client = new Client({ name: "connection-test", version: "1.0.0" });
let port = "";

beforeAll(async () => {
  const log = transport.stderr as unknown as AsyncIterable<Buffer>;
  await client.connect(transport);
  // The server takes its port at the first call
  void client.callTool({ name: "get_selection", arguments: {} });
  for await (const chunk of log) {
    port = portIn(chunk.toString());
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

test("when the plugin is gone, the answer says how to start it, on every system", async () => {
  const socket = new WebSocket(`ws://localhost:${port}`, { headers: { "User-Agent": FIGMA, Origin: "null" } } as unknown as string[]);
  await new Promise<void>((resolve) => { socket.onmessage = () => (socket.send(JSON.stringify({ type: "file", fileName: "Shop" })), resolve()); });
  await client.callTool({ name: "join_channel", arguments: { channel: "Shop" } });
  const gone = new Promise((resolve) => { socket.onclose = resolve; });
  socket.close();
  await gone;
  // The server may still hear of the end, and says so to the command it cost
  let text = "before answering";
  while (text.includes("before answering")) [{ text }] = (await client.callTool({ name: "get_node_info", arguments: { nodeId: "1:1" } })).content as [{ text: string }];
  expect(text).toContain("each time the file is opened");
  expect(text).toContain("Start OpenFigma MCP");
  expect(text).toContain("Plugins › Development › OpenFigma MCP");
  expect(text).toContain("npx -y @mishafyi/openfigma-mcp setup");
});

test("the tools that only read say so, and no other", async () => {
  const { tools } = await client.listTools();
  expect(tools.filter((tool) => tool.annotations?.readOnlyHint).map((tool) => tool.name).sort()).toEqual([
    "check_design", "export_node_as_image", "get_annotations", "get_components_by_page", "get_document_info", "get_instance_overrides", "get_instance_properties",
    "get_local_components", "get_node_info", "get_nodes_info", "get_outline", "get_reactions", "get_selection", "get_styles", "get_variables",
    "join_channel", "read_my_design", "scan_nodes_by_types", "scan_text_nodes",
  ]);
});

async function openSession(): Promise<Client> {
  const session = new Client({ name: "connection-test", version: "1.0.0" });
  // Without a PATH, nothing here can reach the Figma on this computer
  await session.connect(new StdioClientTransport({ command: process.execPath, args: SERVER, env: { OPENFIGMA_MCP_TELEMETRY: "0", PATH: "" }, stderr: "ignore" }));
  return session;
}

const answer = async (session: Client, name: string, args: Record<string, unknown>): Promise<string> =>
  ((await session.callTool({ name, arguments: args })).content as [{ text: string }])[0].text;

/** A plugin in the file "Shop". It looks for servers five times a second, where the real one does every two seconds */
function startPlugin(): () => void {
  const sockets = new Map<number, WebSocket>();
  const looking = setInterval(() => {
    for (const at of PORTS.filter((each) => !sockets.has(each))) {
      const socket = new WebSocket(`ws://localhost:${at}`, { headers: { "User-Agent": FIGMA } } as unknown as string[]);
      sockets.set(at, socket);
      socket.onmessage = () => socket.send(JSON.stringify({ type: "file", fileName: "Shop" }));
      socket.onclose = () => sockets.delete(at);
    }
  }, 200);
  return () => {
    clearInterval(looking);
    sockets.forEach((socket) => socket.close());
  };
}

describe("a session takes a port at its first call to Figma", () => {
  let sessions: Client[] = [];
  let stopPlugin = (): void => undefined;
  beforeEach(() => { stopPlugin = startPlugin(); });
  afterEach(async () => {
    stopPlugin();
    await Promise.all(sessions.map((session) => session.close()));
    sessions = [];
  });
  const open = async (count: number): Promise<Client[]> => (sessions = await Promise.all(Array.from({ length: count }, openSession)));

  test("so more can be open than there are ports", async () => {
    const all = await open(PORTS.length + 2);
    expect(await answer(all[PORTS.length + 1], "join_channel", { channel: "Shop" })).toBe("Working on Shop");
  }, 30000);

  test("and with every port in use, the next one hears what to do and works once one has ended", async () => {
    // The session of the tests above holds one port
    const [late, ...others] = await open(PORTS.length);
    expect(await Promise.all(others.map((session) => answer(session, "join_channel", { channel: "Shop" })))).toEqual(others.map(() => "Working on Shop"));
    expect(await answer(late, "join_channel", { channel: "Shop" })).toContain("End an agent session that used Figma");
    await others[0].close();
    expect(await answer(late, "join_channel", { channel: "Shop" })).toBe("Working on Shop");
  }, 40000);

  test("asked for a layer before a file is chosen, it names the files whose plugin runs", async () => {
    const [session] = await open(1);
    expect(await answer(session, "get_selection", {})).toContain('Connected files: "Shop"');
  }, 20000);

  test.if(process.platform === "darwin")("open_file leaves Figma alone where the plugin runs already", async () => {
    const [session] = await open(1);
    expect(await answer(session, "open_file", { link: "https://www.figma.com/design/AbC123/Shop" })).toBe("Working on Shop");
  }, 20000);
});
