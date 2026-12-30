/** `openfigma-mcp setup`: the plugin into Figma's list, and the server into the coding agents' settings by add-mcp. `openfigma-mcp plugin` does the first half */
import { agents, detectGlobalAgents, listInstalledServers, upsertServer, type AgentType } from "add-mcp";
import { execFile } from "child_process";
import { copyFileSync, existsSync, readFileSync, renameSync, writeFileSync } from "fs";
import { homedir } from "os";
import { join } from "path";
import { promisify } from "util";
import { z } from "zod";

export const PLUGIN_ID = "6041726830766679419";
export const PACKAGE = "@mishafyi/openfigma-mcp";
const SERVER = "OpenFigma-MCP";
const run = promisify(execFile);

const Extension = z.looseObject({ id: z.number(), manifestPath: z.string(), lastKnownPluginId: z.string().optional() });
/** The part of Figma's settings that lists the plugins in development; the rest stays as it is */
const Settings = z.looseObject({ localFileExtensions: z.array(Extension).optional() });
export type Settings = z.infer<typeof Settings>;

const settingsIn = (file: string): Settings => Settings.parse(JSON.parse(readFileSync(file, "utf8")));

/** Where the Figma app keeps its settings; there is no app for Linux */
export function settingsFile(): string | null {
  if (process.platform === "darwin") return join(homedir(), "Library", "Application Support", "Figma", "settings.json");
  if (process.platform === "win32") return join(process.env.APPDATA ?? join(homedir(), "AppData", "Roaming"), "Figma", "settings.json");
  return null;
}

/** The manifest Figma runs the plugin from, if the plugin is in its list and still on the disk */
export function findPlugin(settings: string): string | null {
  const found = settingsIn(settings).localFileExtensions?.find(({ lastKnownPluginId, manifestPath }) => lastKnownPluginId === PLUGIN_ID && existsSync(manifestPath));
  return found?.manifestPath ?? null;
}

/** Puts the plugin in `folder` into the list, as "Import plugin from manifest…" does; false when it is there already. Figma must be closed: it writes the file as it quits */
export function addPlugin(settings: string, folder: string): boolean {
  if (findPlugin(settings) !== null) return false;
  const current = settingsIn(settings);
  const list = current.localFileExtensions ?? [];
  const id = Math.max(0, ...list.map((entry) => entry.id)) + 1;
  const next: Settings = {
    ...current,
    localFileExtensions: [
      ...list,
      { id, manifestPath: join(folder, "manifest.json"), lastKnownName: "OpenFigma MCP", lastKnownPluginId: PLUGIN_ID, fileMetadata: { type: "manifest", codeFileId: id + 1, uiFileIds: [id + 2] } },
      { id: id + 1, manifestPath: join(folder, "code.js"), fileMetadata: { type: "code", manifestFileId: id } },
      { id: id + 2, manifestPath: join(folder, "ui.html"), fileMetadata: { type: "ui", manifestFileId: id } },
    ],
  };
  copyFileSync(settings, `${settings}.before-openfigma`);
  // Whole or not at all: Figma can start any moment
  writeFileSync(`${settings}.openfigma`, JSON.stringify(next, null, 2));
  renameSync(`${settings}.openfigma`, settings);
  return true;
}

export async function isFigmaOpen(): Promise<boolean> {
  if (process.platform === "win32") return (await run("tasklist", ["/FI", "IMAGENAME eq Figma.exe", "/NH"])).stdout.includes("Figma.exe");
  try {
    await run("pgrep", ["-x", "Figma"]);
    return true;
  } catch (error) {
    // How pgrep says that there is none
    if ((error as { code?: unknown }).code === 1) return false;
    throw error;
  }
}

const LOOK_EVERY_MS = 2000;
/** Whether Figma is closed, or gets closed in the time given */
async function hasFigmaClosed(waitMs: number, say: (line: string) => void): Promise<boolean> {
  for (let waited = 0; await isFigmaOpen(); waited += LOOK_EVERY_MS) {
    if (waited >= waitMs) return false;
    if (waited === 0) say(`Figma is open. Quit it, and this goes on by itself (it waits ${waitMs / 60_000} minutes) …`);
    await new Promise((resolve) => setTimeout(resolve, LOOK_EVERY_MS));
  }
  return true;
}

/** What is left to do by hand in Figma */
const byHand = (folder: string): string => `In the Figma desktop app, open a file, then Plugins › Development › Import plugin from manifest…, and pick ${join(folder, "manifest.json")}`;

/** Puts the plugin saved in `folder` into Figma, and says how it went. Figma may take `waitMs` to be closed */
export async function setUpFigma(folder: string, waitMs: number, say: (line: string) => void): Promise<string> {
  const settings = settingsFile();
  if (settings === null || !existsSync(settings)) return byHand(folder);
  const there = findPlugin(settings);
  if (there !== null) return `✓ Figma has the plugin already, from ${there}`;
  if (!(await hasFigmaClosed(waitMs, say))) return `${byHand(folder)}. Or quit Figma and run this again`;
  addPlugin(settings, folder);
  return `✓ Figma has the plugin under Plugins › Development (its settings from before: ${settings}.before-openfigma)`;
}

export interface Agent {
  readonly type: AgentType;
  readonly name: string;
  readonly path: string;
  readonly hasServer: boolean;
}

/** The agents on this computer, and which of them have the server, under whatever name */
export async function agentsHere(): Promise<readonly Agent[]> {
  const found = await listInstalledServers({ global: true, agents: await detectGlobalAgents() });
  return found.map(({ agentType, displayName, configPath, servers }) => ({
    type: agentType,
    name: displayName,
    path: configPath,
    hasServer: servers.some(({ serverName, config }) => serverName.toLowerCase() === SERVER.toLowerCase() || JSON.stringify(config).includes(PACKAGE)),
  }));
}

/** add-mcp writes TOML anew and drops the comments in it; these agents' own command keeps them */
const hasTomlComments = (text: string): boolean => text.replace(/"(?:\\.|[^"\\\n])*"|'[^'\n]*'/g, "").includes("#");
const OWN_COMMAND: Partial<Record<AgentType, string>> = { codex: "codex", "grok-build": "grok" };

function setUpAgent({ type, name, path, hasServer }: Agent): string {
  if (hasServer) return `✓ ${name} has it already`;
  const own = OWN_COMMAND[type];
  if (own && existsSync(path) && hasTomlComments(readFileSync(path, "utf8"))) {
    return `${name}: run this, as ${path} has comments that would get lost here:\n    ${own} mcp add ${SERVER} -- npx -y ${PACKAGE}`;
  }
  const { success, error } = upsertServer(type, SERVER, { command: "npx", args: ["-y", PACKAGE] });
  return success ? `✓ ${name}: added to ${path}` : `✗ ${name}: ${error ?? "not added"}`;
}

/** Sets everything up and says how it went, line by line. `wanted` are the agents asked for by name; without any, all on this computer */
export async function setUp(folder: string, wanted: readonly string[], say: (line: string) => void): Promise<number> {
  const unknown = wanted.filter((type) => !(type in agents));
  if (unknown.length > 0) {
    say(`There is no agent called ${unknown.join(" or ")} here. These are known: ${Object.keys(agents).join(", ")}`);
    return 1;
  }
  const here = (await agentsHere()).filter(({ type }) => wanted.length === 0 || wanted.includes(type));
  const lines = here.map(setUpAgent);
  for (const line of lines) say(line);
  if (here.length === 0) say(`No coding agent was found. Most take: npx -y ${PACKAGE}`);
  say(await setUpFigma(folder, 120_000, say));
  say("\nNow restart your agent, open a file in the Figma app and run Plugins › Development › OpenFigma MCP. Then give your agent the file's link.");
  return lines.some((line) => line.startsWith("✗")) ? 1 : 0;
}
