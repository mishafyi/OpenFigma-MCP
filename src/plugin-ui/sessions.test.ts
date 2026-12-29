import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { pause, receiveFromFigma, resume, watchConnection } from "./sessions";
import type { Connection } from "./sessions";

const SERVER = fileURLToPath(new URL("../server/server.ts", import.meta.url));

async function portInLog(log: AsyncIterable<Buffer>): Promise<string> {
  let text = "";
  for await (const chunk of log) {
    text += chunk.toString();
    const port = /\b31[56]\d\b/.exec(text);
    if (port) return port[0];
  }
  throw new Error(`The server named no port: ${text}`);
}

test("a session's commands reach Figma through the window, until it is paused", async () => {
  const transport = new StdioClientTransport({ command: process.execPath, args: [SERVER], env: { OPENFIGMA_MCP_TELEMETRY: "0" }, stderr: "pipe" });
  const client = new Client({ name: "sessions-test", version: "1.0.0" });
  await client.connect(transport);
  const port = await portInLog(transport.stderr as unknown as AsyncIterable<Buffer>);
  const call = async (name: string, args: Record<string, unknown>): Promise<string> =>
    ((await client.callTool({ name, arguments: args })).content as { text: string }[])[0].text;

  const RealWebSocket = globalThis.WebSocket;
  Object.assign(globalThis, {
    // Only the test's own server answers, so the live sessions on this computer never see the test's file
    WebSocket: new Proxy(RealWebSocket, {
      construct: (target, [url]: [string]) =>
        new target(url.endsWith(`:${port}`) ? url : "ws://localhost:1", { headers: { "User-Agent": "Figma/126.13.7" } } as unknown as string[]),
    }),
    // Stands in for a code.js without run_script: answers a command with its own name, later, as messages between windows arrive
    parent: {
      postMessage: ({ pluginMessage: { type, id, command } }: { pluginMessage: Record<string, string> }): void => {
        if (type === "execute-command")
          setTimeout(() => receiveFromFigma(command === "run_script"
            ? { type: "command-error", id, error: "Unknown command: run_script" }
            : { type: "command-result", id, result: { ran: command } }), 0);
      },
    },
  });
  try {
    const seen: Connection[] = [];
    watchConnection((connection) => seen.push(connection));
    receiveFromFigma({ type: "auto-connect", fileName: "My app" });

    expect(await call("join_channel", { channel: "My app" })).toContain("Working on My app");
    expect(await call("get_document_info", {})).toBe('{"ran":"get_document_info"}');
    expect(await call("run_script", { code: "return 1" })).toContain("update it with `npx -y @mishafyi/openfigma-mcp plugin`");
    expect(seen.some(({ sessions }) => sessions[0]?.busy)).toBe(true);
    expect(seen.at(-1)).toMatchObject({ fileName: "My app", paused: false, sessions: [{ port: Number(port), busy: false }] });

    pause();
    while (seen.at(-1)?.sessions.length) await Bun.sleep(20);
    expect(await call("get_document_info", {})).toContain("isn't connected");
    resume();
    expect(await call("join_channel", { channel: "My app" })).toContain("Working on My app");
  } finally {
    globalThis.WebSocket = RealWebSocket;
    await client.close();
  }
}, 30000);
