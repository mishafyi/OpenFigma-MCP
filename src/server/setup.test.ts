import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addPlugin, findPlugin, PLUGIN_ID, type Settings } from "./setup.js";

let folder = "";
let settings = "";
let plugin = "";
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "openfigma-setup-"));
  settings = join(folder, "settings.json");
  plugin = join(folder, "OpenFigma plugin");
  mkdirSync(plugin);
  writeFileSync(join(plugin, "manifest.json"), "{}");
});
afterEach(() => rmSync(folder, { recursive: true }));
const read = (): Settings => JSON.parse(readFileSync(settings, "utf8")) as Settings;
const write = (value: object): void => writeFileSync(settings, JSON.stringify(value));

test("the plugin joins Figma's list as Figma itself writes it, and all else stays", () => {
  const other = { id: 4, manifestPath: "/other/manifest.json", lastKnownPluginId: "1", fileMetadata: { type: "manifest", codeFileId: 5, uiFileIds: [] } };
  write({ theme: "dark", localFileExtensions: [other] });
  expect(findPlugin(settings)).toBeNull();
  expect(addPlugin(settings, plugin)).toBe(true);
  expect(read()).toEqual({ theme: "dark", localFileExtensions: [
    other,
    { id: 5, manifestPath: join(plugin, "manifest.json"), lastKnownName: "OpenFigma MCP", lastKnownPluginId: PLUGIN_ID, fileMetadata: { type: "manifest", codeFileId: 6, uiFileIds: [7] } },
    { id: 6, manifestPath: join(plugin, "code.js"), fileMetadata: { type: "code", manifestFileId: 5 } },
    { id: 7, manifestPath: join(plugin, "ui.html"), fileMetadata: { type: "ui", manifestFileId: 5 } },
  ] });
  expect(findPlugin(settings)).toBe(join(plugin, "manifest.json"));
  expect(JSON.parse(readFileSync(`${settings}.before-openfigma`, "utf8"))).toEqual({ theme: "dark", localFileExtensions: [other] });
});

test("a plugin that is there stays as it is, and one whose folder is gone doesn't count", () => {
  write({});
  expect(addPlugin(settings, plugin)).toBe(true);
  const once = readFileSync(settings, "utf8");
  expect(addPlugin(settings, plugin)).toBe(false);
  expect(readFileSync(settings, "utf8")).toBe(once);
  write({ localFileExtensions: [{ id: 1, manifestPath: "/gone/manifest.json", lastKnownPluginId: PLUGIN_ID, fileMetadata: { type: "manifest", codeFileId: 2, uiFileIds: [3] } }] });
  expect(addPlugin(settings, plugin)).toBe(true);
  expect(read().localFileExtensions?.length).toBe(4);
});

test("the plugin's ID in its manifest is the one setup writes", () => {
  expect((JSON.parse(readFileSync(new URL("../plugin/manifest.json", import.meta.url), "utf8")) as { id: string }).id).toBe(PLUGIN_ID);
});

/** Runs `openfigma-mcp <command>` with `home` as the home folder */
async function command(home: string, ...args: string[]): Promise<{ text: string; exitCode: number }> {
  const run = Bun.spawn([process.execPath, new URL("./server.ts", import.meta.url).pathname.replaceAll("%20", " "), ...args], { env: { ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: "", CLAUDE_CONFIG_DIR: "", OPENFIGMA_MCP_TELEMETRY: "0" }, stdout: "pipe", stderr: "ignore" });
  return { text: await new Response(run.stdout).text(), exitCode: await run.exited };
}
const isFigmaOpen = Bun.spawnSync(["pgrep", "-x", "Figma"]).exitCode === 0;

test.if(process.platform !== "win32" && !isFigmaOpen)("`openfigma-mcp setup` adds the server to each agent once, and keeps a file whose comments it would lose", async () => {
  mkdirSync(join(folder, ".cursor"));
  mkdirSync(join(folder, ".codex"));
  writeFileSync(join(folder, ".claude.json"), JSON.stringify({ mcpServers: { "My Figma": { command: "npx", args: ["-y", "@mishafyi/openfigma-mcp@latest"] } } }));
  writeFileSync(join(folder, ".codex", "config.toml"), "model = \"x\" # my model\n");
  const figma = join(folder, "Library", "Application Support", "Figma");
  mkdirSync(figma, { recursive: true });
  writeFileSync(join(figma, "settings.json"), "{}");

  const { text, exitCode } = await command(folder, "setup");
  expect(exitCode, text).toBe(0);
  expect(JSON.parse(readFileSync(join(folder, ".cursor", "mcp.json"), "utf8"))).toEqual({ mcpServers: { "OpenFigma-MCP": { command: "npx", args: ["-y", "@mishafyi/openfigma-mcp"] } } });
  expect(Object.keys((JSON.parse(readFileSync(join(folder, ".claude.json"), "utf8")) as { mcpServers: object }).mcpServers)).toEqual(["My Figma"]);
  expect(readFileSync(join(folder, ".codex", "config.toml"), "utf8")).toBe("model = \"x\" # my model\n");
  expect(text).toContain("codex mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp");
  expect(existsSync(join(folder, "OpenFigma plugin", "manifest.json"))).toBe(true);
  if (process.platform === "darwin") expect(findPlugin(join(figma, "settings.json"))).toBe(join(folder, "OpenFigma plugin", "manifest.json"));

  const again = await command(folder, "setup", "cursor");
  expect(again.exitCode, again.text).toBe(0);
  expect(again.text).toContain("Cursor has it already");
  expect(again.text).not.toContain("Claude Code");
}, 40000);

test.if(process.platform === "darwin" && !isFigmaOpen)("`openfigma-mcp plugin` puts it into Figma as well, and leaves the agents alone", async () => {
  mkdirSync(join(folder, ".cursor"));
  const figma = join(folder, "Library", "Application Support", "Figma");
  mkdirSync(figma, { recursive: true });
  writeFileSync(join(figma, "settings.json"), "{}");
  const { text, exitCode } = await command(folder, "plugin");
  expect(exitCode, text).toBe(0);
  expect(findPlugin(join(figma, "settings.json"))).toBe(join(folder, "OpenFigma plugin", "manifest.json"));
  expect(existsSync(join(folder, ".cursor", "mcp.json"))).toBe(false);
}, 20000);

test("`openfigma-mcp setup` names the agents it knows when asked for another", async () => {
  const { text, exitCode } = await command(folder, "setup", "clippy");
  expect(exitCode).toBe(1);
  expect(text).toContain("claude-code");
}, 20000);
