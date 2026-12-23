// Builds the plugin's window, src/plugin/ui.html, from src/plugin-ui/. Usage: bun run build:plugin
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { BunPlugin } from "bun";

const SOURCE = fileURLToPath(new URL("./index.html", import.meta.url));
const WINDOW = fileURLToPath(new URL("../plugin/ui.html", import.meta.url));
const LICENSES = ["../../node_modules/@create-figma-plugin/ui/LICENSE.md", "../../node_modules/preact/LICENSE"];

// @create-figma-plugin/ui marks the stylesheets whose class names stay as they are with "!", for its own build tool
const plainStylesheets: BunPlugin = {
  name: "plain-stylesheets",
  setup(build) {
    build.onResolve({ filter: /^!/ }, ({ path, importer }) => ({ path: resolve(dirname(importer), path.slice(1)) }));
  },
};

/** The window as one HTML file, which is all Figma takes, with the licenses of the libraries inside it. */
export async function buildPluginWindow(): Promise<string> {
  const { outputs } = await Bun.build({
    entrypoints: [SOURCE],
    compile: true,
    target: "browser",
    minify: true,
    plugins: [plainStylesheets],
  });
  const licenses = await Promise.all(LICENSES.map((path) => Bun.file(new URL(path, import.meta.url)).text()));
  return `${await outputs[0].text()}\n<!--\n${licenses.join("\n")}-->\n`;
}

if (import.meta.main) await Bun.write(WINDOW, await buildPluginWindow());
