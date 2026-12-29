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

// Joins the server on `port`, if there is one, as the file `fileName`, and answers every command with that port.
function fakePlugin(port: number, fileName: string): Promise<void> {
  return new Promise((resolve) => {
    const socket = new WebSocket(`ws://localhost:${port}`, { headers: { "User-Agent": "Figma/126.13.7" } });
    socket.on("error", () => resolve()); // nothing listens on this port
    socket.on("message", (data) => {
      const message = JSON.parse(data.toString()) as { type: string; id?: string };
      if (message.type === "hello") {
        socket.send(JSON.stringify({ type: "file", fileName }));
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
await Promise.all(PORTS.map((port) => fakePlugin(port, "Перевірка: my app (v2) & more")));
const join = (client: Client, channel: string): Promise<string> => call(client, "join_channel", { channel });
const link = `https://www.figma.com/design/Ab12Cd34Ef56Gh78Ij90Kl/${encodeURIComponent("Перевірка--my-app--v2----more")}?node-id=0-1&t=x`;
assert.match(await join(a, link), /^Working on Перевірка: my app/, "a file's link finds it");
assert.match(await join(b, "Перевірка: my app (v2) & more"), /^Working on Перевірка: my app/, "so does its name");
assert.match(await join(a, "Another file"), /isn't running in .*Another file.*Connected files: .*my app/s, "a wrong name lists the open files");
const [portA, portB] = [await portOf(a), await portOf(b)];
assert.notEqual(portA, portB, "each session has its own port");
await a.close();
assert.equal(await portOf(b), portB, "the other session keeps working after one closes");
await Promise.all(PORTS.map((port) => fakePlugin(port, "Перевірка: my app (v2) & more")));
assert.match(await call(b, "get_document_info", {}), /2 open files/, "two files of one name are never guessed between");
await b.close();
console.log(`OK: sessions on ports ${portA} and ${portB} work independently`);
process.exit(0); // the fake plugin's sockets would keep the process alive
