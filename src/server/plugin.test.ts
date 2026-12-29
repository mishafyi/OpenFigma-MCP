import { expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SERVER = fileURLToPath(new URL("./server.ts", import.meta.url));
const PLUGIN = fileURLToPath(new URL("../plugin", import.meta.url));

test("`openfigma-mcp plugin` saves the plugin in the home folder, and again to update it", () => {
  const home = mkdtempSync(join(tmpdir(), "openfigma-"));
  try {
    for (const run of ["first", "second"]) {
      const { exitCode, stdout } = Bun.spawnSync([process.execPath, SERVER, "plugin"], { env: { ...process.env, HOME: home, USERPROFILE: home, OPENFIGMA_MCP_TELEMETRY: "0" } });
      expect(exitCode, run).toBe(0);
      expect(stdout.toString()).toContain(join(home, "OpenFigma plugin", "manifest.json"));
      for (const file of ["manifest.json", "code.js", "ui.html"]) {
        expect(readFileSync(join(home, "OpenFigma plugin", file), "utf8")).toBe(readFileSync(join(PLUGIN, file), "utf8"));
      }
    }
  } finally {
    rmSync(home, { recursive: true });
  }
}, 20000);

/** Starts a server with `home` as the home folder, and ends it once it runs */
async function session(home: string): Promise<void> {
  const server = Bun.spawn([process.execPath, SERVER], { env: { ...process.env, HOME: home, USERPROFILE: home, OPENFIGMA_MCP_TELEMETRY: "0" }, stdin: "pipe", stdout: "ignore", stderr: "pipe" });
  const log = server.stderr.getReader();
  for (let started = ""; !started.includes("running on stdio"); ) started += new TextDecoder().decode((await log.read()).value);
  server.stdin.end();
  await server.exited;
}

test("a session brings an older saved plugin up to date, leaves a newer one alone, and saves none by itself", async () => {
  const home = mkdtempSync(join(tmpdir(), "openfigma-"));
  const folder = join(home, "OpenFigma plugin");
  const code = (): string => readFileSync(join(folder, "code.js"), "utf8");
  const save = (version: string | null): void => {
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "manifest.json"), "{}");
    writeFileSync(join(folder, "code.js"), "// saved earlier");
    if (version === null) rmSync(join(folder, "version"), { force: true });
    else writeFileSync(join(folder, "version"), version);
  };
  try {
    await session(home);
    expect(existsSync(folder)).toBe(false);
    for (const older of [null, "0.8.1"]) {
      save(older);
      await session(home);
      expect(code(), String(older)).toBe(readFileSync(join(PLUGIN, "code.js"), "utf8"));
    }
    save("99.0.0");
    await session(home);
    expect(code()).toBe("// saved earlier");
  } finally {
    rmSync(home, { recursive: true });
  }
}, 40000);
