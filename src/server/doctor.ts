/** `openfigma-mcp doctor`: goes the whole way from the agent to a Figma file, and says for each fault what repairs it */
import { existsSync, readFileSync } from "fs";
import { dirname, join } from "path";
import { findPlugin, PACKAGE, type Agent } from "./setup.js";
import { isOlder } from "./version.js";

export interface Patient {
  readonly version: string;
  /** Where `plugin` and `setup` save the plugin */
  readonly folder: string;
  /** Figma's settings file; null where Figma has no app */
  readonly settings: string | null;
  readonly newest: () => Promise<string>;
  readonly agents: () => Promise<readonly Agent[]>;
  readonly listen: () => Promise<number>;
  readonly isFigmaOpen: () => Promise<boolean>;
  /** The files whose plugin has connected */
  readonly connected: () => readonly string[];
  /** How long the plugin may take to find this server */
  readonly waitMs: number;
}

const START = "in the Figma app, open your file and run Plugins › Development › OpenFigma MCP";
const said = (error: unknown): string => (error instanceof Error ? error.message : String(error));

async function versionLine({ version, newest }: Patient): Promise<string> {
  try {
    const latest = await newest();
    return !isOlder(version, latest)
      ? `✓ OpenFigma ${version}, the newest, on Node.js ${process.versions.node}`
      : `✗ This is OpenFigma ${version}, and ${latest} is out: npx -y ${PACKAGE}@latest brings it, then restart your agent`;
  } catch (error) {
    return `– OpenFigma ${version}; npm didn't say whether it is the newest: ${said(error)}`;
  }
}

async function agentLine({ agents }: Patient): Promise<string> {
  const here = await agents();
  const having = here.filter(({ hasServer }) => hasServer).map(({ name }) => name);
  if (having.length > 0) return `✓ The server is in the settings of ${having.join(", ")}`;
  return `✗ No agent has the server: npx -y ${PACKAGE} setup adds it to ${here.length > 0 ? here.map(({ name }) => name).join(", ") : "those it knows"}`;
}

function pluginLine({ settings, folder, version }: Patient): string {
  if (settings === null) return "– Figma has no app for this system, and only its app runs plugins from a folder";
  if (!existsSync(settings)) return `✗ Figma keeps no settings here (${settings}): install its app from https://www.figma.com/downloads and open it once`;
  const manifest = findPlugin(settings);
  if (manifest === null) return `✗ Figma doesn't have the plugin: npx -y ${PACKAGE} setup adds it`;
  const file = join(folder, "version");
  // A folder without the file is from before 0.8.2
  const saved = existsSync(file) ? readFileSync(file, "utf8") : "0.8.1";
  if (dirname(manifest) === folder && isOlder(saved, version)) return `✗ The saved plugin is ${saved}, and the server ${version}: npx -y ${PACKAGE} plugin renews it; then run it again in your file`;
  return `✓ Figma has the plugin, from ${dirname(manifest)}`;
}

async function connectionLine({ listen, isFigmaOpen, connected, waitMs }: Patient): Promise<string> {
  try {
    await listen();
  } catch (error) {
    return `✗ ${said(error)}: close an agent's session you no longer need`;
  }
  for (let waited = 0; connected().length === 0 && waited < waitMs; waited += 250) await new Promise((resolve) => setTimeout(resolve, 250));
  const files = connected();
  if (files.length > 0) return `✓ The plugin answers from ${files.map((name) => JSON.stringify(name)).join(", ")}`;
  return (await isFigmaOpen()) ? `✗ No file answers: ${START}` : `✗ Figma isn't open: ${START}`;
}

export async function examine(patient: Patient): Promise<{ readonly lines: readonly string[]; readonly isHealthy: boolean }> {
  const lines = await Promise.all([versionLine(patient), agentLine(patient), pluginLine(patient), connectionLine(patient)]);
  return { lines, isHealthy: !lines.some((line) => line.startsWith("✗")) };
}
