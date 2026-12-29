import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { COPIES, FILES, ROOT, written } from "./agent-plugin";

test("what the plugin stores read is up to date: node scripts/agent-plugin.ts", () => {
  for (const [file, content] of Object.entries(FILES)) expect(readFileSync(join(ROOT, file), "utf8"), file).toBe(written(content));
  for (const [from, to] of Object.entries(COPIES)) {
    const listed = statSync(join(ROOT, from)).isDirectory() ? readdirSync(join(ROOT, from), { recursive: true, encoding: "utf8" }).filter((path) => path.includes(".")) : [""];
    for (const path of listed) expect(readFileSync(join(ROOT, to, path)).equals(readFileSync(join(ROOT, from, path))), join(to, path)).toBe(true);
  }
});
