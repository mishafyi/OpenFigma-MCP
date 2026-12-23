import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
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
