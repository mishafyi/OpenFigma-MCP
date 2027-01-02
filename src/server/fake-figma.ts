/** For tests: a server as an agent's client starts it, with a stand-in for the plugin in a file named "My app" */
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const path = (file: string): string => fileURLToPath(new URL(file, import.meta.url));
/** What starts a server on the tests' ports */
export const SERVER = ["--preload", path("./test-ports.ts"), path("./server.ts")];
/** The port in a server's log */
export const portIn = (log: string): string => /"port":(\d+)/.exec(log)?.[1] ?? "";

export const FIGMA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Figma/126.13.7 Chrome/156.0.8078.149 Electron/45.8.0 Safari/537.36 FigmaARM";

type Params = Record<string, unknown>;
export interface Session {
  /** A tool's text, with `isError` when it failed */
  readonly call: (name: string, args: Params) => Promise<{ readonly text: string; readonly isError: boolean }>;
  /** The commands Figma got */
  readonly commands: readonly { readonly command: string; readonly params: Params }[];
  readonly client: Client;
  readonly close: () => Promise<void>;
}

/** `answers` by command; one that throws is Figma's error */
export async function sessionWithFigma(answers: Record<string, (params: Params) => unknown>): Promise<Session> {
  const transport = new StdioClientTransport({ command: process.execPath, args: SERVER, env: { ...process.env, OPENFIGMA_MCP_TELEMETRY: "0" } as Record<string, string>, stderr: "pipe" });
  const client = new Client({ name: "session-test", version: "1.0.0" });
  await client.connect(transport);
  const call: Session["call"] = async (name, args) => {
    const { content, isError } = await client.callTool({ name, arguments: args });
    return { text: (content as { text?: string }[]).map(({ text }) => text ?? "").join("\n"), isError: isError === true };
  };
  // The server takes its port at the first call
  const joined = call("join_channel", { channel: "My app" });
  let port = "";
  for await (const chunk of transport.stderr as unknown as AsyncIterable<Buffer>) {
    port = portIn(chunk.toString());
    if (port) break;
  }
  const commands: { command: string; params: Params }[] = [];
  const socket = new WebSocket(`ws://localhost:${port}`, { headers: { "User-Agent": FIGMA } } as unknown as string[]);
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(String(data)) as { type: string; id: string; command: string; params: Params };
    if (message.type === "hello") return socket.send(JSON.stringify({ type: "file", fileName: "My app" }));
    if (message.type !== "command") return;
    commands.push({ command: message.command, params: message.params });
    try {
      const answer = answers[message.command];
      if (!answer) throw new Error(`Unknown command: ${message.command}`);
      socket.send(JSON.stringify({ type: "result", id: message.id, result: answer(message.params) }));
    } catch (error) {
      socket.send(JSON.stringify({ type: "error", id: message.id, error: error instanceof Error ? error.message : String(error) }));
    }
  };
  await joined;
  return { call, commands, client, close: async () => (socket.close(), client.close()) };
}
