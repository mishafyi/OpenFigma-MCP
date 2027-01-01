import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { untilSteady, untilStill } from "./menu.js";

const SERVER = fileURLToPath(new URL("./server.ts", import.meta.url));

// By the schema alone: a call that got through would start Figma
test.if(process.platform === "darwin")("open_file takes a file's link and no other page of Figma's", async () => {
  const client = new Client({ name: "open-file-test", version: "1.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [SERVER], env: { OPENFIGMA_MCP_TELEMETRY: "0" }, stderr: "ignore" }));
  try {
    const tool = (await client.listTools()).tools.find(({ name }) => name === "open_file");
    const { pattern } = tool?.inputSchema.properties?.link as { pattern: string };
    for (const link of ["https://www.figma.com/design/AbC123/My-app?node-id=1-2", "https://www.figma.com/board/AbC123/Notes", "https://figma.com/file/AbC123"]) {
      expect(link).toMatch(new RegExp(pattern));
    }
    for (const link of ["https://www.figma.com/files/recent", "https://www.figma.com/", "https://example.com/design/AbC123"]) {
      expect(link).not.toMatch(new RegExp(pattern));
    }
  } finally {
    await client.close();
  }
}, 20000);

// Seen in Figma on December 30: the last file's menu for two seconds, none while the file loaded, then its own
test("the plugin's menu item counts once it has stayed, not while Figma still shows the last file's", async () => {
  const menu = [true, true, true, true, false, false, false, true, true, true, true, true, true, true];
  let looks = 0;
  expect(await untilSteady(async () => menu[looks++] ?? false, 0)).toBe(true);
  expect(looks).toBe(13);
});

test("a menu that never settles is given up", async () => {
  let looks = 0;
  expect(await untilSteady(async () => looks++ % 2 === 0, 0)).toBe(false);
});

// Seen on January 1: keys typed while Figma was in front switched its tool, and the plugin didn't start
test("Figma comes to the front once nobody has touched keyboard or mouse for a moment, or has for too long", async () => {
  const idle = [40, 900, 30, 400, 1600, 5];
  let looks = 0;
  await untilStill(async () => idle[looks++] ?? 0, { stillMs: 1500, mostMs: 10_000, everyMs: 0 });
  expect(looks).toBe(5);
  looks = 0;
  await untilStill(async () => (looks++, 0), { stillMs: 1500, mostMs: 30, everyMs: 5 });
  expect(looks).toBeGreaterThan(1);
});
