import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { examine, type Patient } from "./doctor.js";
import { FIGMA } from "./fake-figma.js";
import { addPlugin } from "./setup.js";

let folder = "";
let healthy: Patient;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "openfigma-doctor-"));
  const plugin = join(folder, "OpenFigma plugin");
  mkdirSync(plugin);
  writeFileSync(join(plugin, "manifest.json"), "{}");
  writeFileSync(join(plugin, "version"), "0.9.0");
  const settings = join(folder, "settings.json");
  writeFileSync(settings, "{}");
  addPlugin(settings, plugin);
  healthy = {
    version: "0.9.0", folder: plugin, settings,
    newest: async () => "0.9.0",
    agents: async () => [{ type: "cursor", name: "Cursor", path: "/c.json", hasServer: true }],
    listen: async () => 3155,
    isFigmaOpen: async () => true,
    connected: () => ["My app"],
    waitMs: 0,
  };
});
afterEach(() => rmSync(folder, { recursive: true }));

test("a healthy setup has nothing to repair", async () => {
  const { lines, isHealthy } = await examine(healthy);
  expect(isHealthy, lines.join("\n")).toBe(true);
  expect(lines.at(-1)).toBe('✓ The plugin answers from "My app"');
});

test("each fault comes with its repair, and what follows from it isn't blamed", async () => {
  const faults: [Partial<Patient>, RegExp][] = [
    [{ version: "0.8.3" }, /^✗ This is OpenFigma 0\.8\.3, and 0\.9\.0 is out: .*@latest/],
    [{ settings: join(tmpdir(), "no-such-settings.json") }, /^✗ Figma keeps no settings here/],
    [{ agents: async () => [{ type: "cursor", name: "Cursor", path: "/c.json", hasServer: false }] }, /^✗ No agent has the server: .*setup/],
    [{ listen: async () => { throw new Error("Ports 3155–3164 are all taken by other OpenFigma servers"); } }, /^✗ Ports 3155–3164 are all taken/],
    [{ isFigmaOpen: async () => false, connected: () => [] }, /^✗ Figma isn't open/],
    [{ connected: () => [] }, /^✗ No file answers: .*Plugins › Development › OpenFigma MCP/],
  ];
  for (const [fault, repair] of faults) {
    const { lines, isHealthy } = await examine({ ...healthy, ...fault });
    const bad = lines.filter((line) => line.startsWith("✗"));
    expect(isHealthy).toBe(false);
    expect(bad.length, bad.join("\n")).toBe(1);
    expect(bad[0]).toMatch(repair);
  }
});

test("an older saved plugin and one Figma doesn't have are found, and npm out of reach is no fault", async () => {
  writeFileSync(join(healthy.folder, "version"), "0.8.1");
  expect((await examine(healthy)).lines).toContainEqual(expect.stringMatching(/^✗ The saved plugin is 0\.8\.1/));
  writeFileSync(join(healthy.folder, "version"), "0.9.0");
  writeFileSync(String(healthy.settings), "{}");
  expect((await examine(healthy)).lines).toContainEqual(expect.stringMatching(/^✗ Figma doesn't have the plugin/));
  const { lines } = await examine({ ...healthy, newest: async () => { throw new Error("offline"); } });
  expect(lines).toContainEqual(expect.stringMatching(/^– .*offline/));
});

test("`openfigma-mcp doctor` listens as a server does and hears the plugin", async () => {
  const run = Bun.spawn([process.execPath, new URL("./server.ts", import.meta.url).pathname.replaceAll("%20", " "), "doctor"], { env: { ...process.env, HOME: folder, USERPROFILE: folder, OPENFIGMA_MCP_TELEMETRY: "0" }, stdout: "pipe", stderr: "pipe" });
  let port = "";
  for await (const chunk of run.stderr) {
    port = /\b31[56]\d\b/.exec(new TextDecoder().decode(chunk))?.[0] ?? "";
    if (port) break;
  }
  const socket = new WebSocket(`ws://localhost:${port}`, { headers: { "User-Agent": FIGMA } } as unknown as string[]);
  socket.onmessage = () => socket.send(JSON.stringify({ type: "file", fileName: "Checkout" }));
  const text = await new Response(run.stdout).text();
  socket.close();
  expect(text).toContain('✓ The plugin answers from "Checkout"');
  expect(await run.exited).toBe(1);
}, 30000);
