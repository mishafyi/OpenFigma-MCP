import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { buildPluginWindow } from "./build";

const WINDOW = fileURLToPath(new URL("../plugin/ui.html", import.meta.url));

test("src/plugin/ui.html, which Figma runs, is built from this folder", async () => {
  const isCurrent = (await Bun.file(WINDOW).text()) === (await buildPluginWindow());
  expect(isCurrent, "ui.html is stale: run `bun run build:plugin`").toBe(true);
}, 20000);
