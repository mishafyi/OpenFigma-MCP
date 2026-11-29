// Checks that two OpenFigma servers run side by side, each on its own port, and that each one's commands reach the
// plugin and come back to that server alone. A fake plugin stands in for Figma. Usage: bun scripts/check-sessions.ts
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const SERVER = fileURLToPath(new URL("../src/server/server.ts", import.meta.url));
const PORTS = Array.from({ length: 10 }, (_, i) => 3155 + i);

async function startSession(): Promise<Client> {
  const client = new Client({ name: "check-sessions", version: "1.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [SERVER], stderr: "ignore" }));
  return client;
}

// Joins the server on `port`, if there is one, and answers every command with that port.
function fakePlugin(port: number): Promise<void> {
  return new Promise((resolve) => {
    const socket = new WebSocket(`ws://localhost:${port}`);
    socket.on("error", () => resolve()); // nothing listens on this port
    socket.on("message", (data) => {
      const message = JSON.parse(data.toString()) as { type: string; id?: string };
      if (message.type === "hello") {
        socket.send(JSON.stringify({ type: "file", fileKey: "check-file", fileName: "Check" }));
        resolve();
      } else if (message.type === "command") {
        socket.send(JSON.stringify({ type: "result", id: message.id, result: { port } }));
      }
    });
  });
}

async function call(client: Client, name: string, args: Record<string, unknown>): Promise<string> {
  const result = await client.callTool({ name, arguments: args });
  return (result.content as { text: string }[])[0].text;
}

const portOf = async (client: Client): Promise<number> =>
  (JSON.parse(await call(client, "get_document_info", {})) as { port: number }).port;

const a = await startSession();
const b = await startSession();
await Promise.all(PORTS.map(fakePlugin));
for (const client of [a, b]) assert.match(await call(client, "join_channel", { channel: "check-file" }), /^Working on Check/);
const [portA, portB] = [await portOf(a), await portOf(b)];
assert.notEqual(portA, portB, "each session has its own port");
await a.close();
assert.equal(await portOf(b), portB, "the other session keeps working after one closes");
await b.close();
console.log(`OK: sessions on ports ${portA} and ${portB} work independently`);
process.exit(0); // the fake plugin's sockets would keep the process alive
