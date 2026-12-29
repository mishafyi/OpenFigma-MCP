import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const CODE = readFileSync(new URL("../plugin/code.js", import.meta.url), "utf8");
type Message = Record<string, unknown> & { type: string };

/** The plugin's code.js against a stand-in for Figma: `layers` by ID */
function plugin(layers: Record<string, object>, stored: Record<string, unknown> = {}) {
  const sent: Message[] = [];
  const ui = { postMessage: (message: Message) => void sent.push(message), resize: () => undefined, onmessage: async (_: Message): Promise<void> => undefined };
  const figma = {
    ui,
    showUI: () => undefined,
    on: () => undefined,
    root: { name: "My app" },
    clientStorage: { getAsync: async (key: string) => stored[key], setAsync: async (key: string, value: unknown) => void (stored[key] = value) },
    getNodeByIdAsync: async (id: string) => layers[id] ?? null,
    base64Decode: (text: string) => new Uint8Array(Buffer.from(text, "base64")),
  };
  new Function("figma", "__html__", CODE)(figma, "");
  const run = async (command: string, params: object): Promise<Message | undefined> => {
    await ui.onmessage({ type: "execute-command", id: "1", command, params });
    return sent.at(-1);
  };
  return { run, sent, stored, tell: (message: Message) => ui.onmessage(message) };
}

test("set_layout_sizing sizes a text layer, and passes on what Figma refuses", async () => {
  const text = { id: "1:2", name: "Title", type: "TEXT", layoutSizingHorizontal: "HUG", layoutSizingVertical: "HUG" };
  const refusing = { id: "1:3", name: "Loose", type: "FRAME", set layoutSizingHorizontal(_: string) { throw new Error("FILL can only be set on children of auto-layout frames"); } };
  const { run } = plugin({ "1:2": text, "1:3": refusing });
  expect(await run("set_layout_sizing", { nodeId: "1:2", layoutSizingHorizontal: "FILL" })).toMatchObject({
    type: "command-result", result: { layoutSizingHorizontal: "FILL", layoutSizingVertical: "HUG" },
  });
  expect(await run("set_layout_sizing", { nodeId: "1:3", layoutSizingHorizontal: "FILL" })).toMatchObject({
    type: "command-error", error: "FILL can only be set on children of auto-layout frames",
  });
});

test("run_script gets Figma and the images, and returns its value", async () => {
  const { run } = plugin({ "1:2": { name: "Card" } });
  const images = [Buffer.from("png").toString("base64")];
  expect(await run("run_script", { code: "const layer = await figma.getNodeByIdAsync('1:2'); return { name: layer.name, bytes: images[0].length }", images }))
    .toMatchObject({ type: "command-result", result: { name: "Card", bytes: 3 } });
  expect(await run("run_script", { code: "figma.root.name // no return", images: [] })).toMatchObject({ result: null });
});

test("run_script fails at once on a value that isn't plain data, which the window couldn't send on", async () => {
  const { run } = plugin({});
  expect(await run("run_script", { code: "const loop = {}; loop.self = loop; return loop", images: [] })).toMatchObject({ type: "command-error" });
  expect(await run("run_script", { code: "return 10n", images: [] })).toMatchObject({ type: "command-error" });
  expect(await run("run_script", { code: "return () => 1", images: [] })).toMatchObject({ result: null });
});

test("run_script says why a script failed, one that doesn't parse too", async () => {
  const { run } = plugin({});
  expect(await run("run_script", { code: "throw new Error('no such style')", images: [] })).toMatchObject({ type: "command-error", error: "no such style" });
  expect(await run("run_script", { code: "return )", images: [] })).toMatchObject({ type: "command-error" });
});

test("a layer whose component set has a conflict is read without its properties, and says why", async () => {
  const main = { name: "Small", parent: { type: "COMPONENT_SET", name: "Tab" } };
  const tab = {
    id: "1:4", name: "Sidebar", type: "INSTANCE",
    exportAsync: async () => ({ document: { id: "1:4", name: "Sidebar", type: "INSTANCE", componentId: "9:1" } }),
    getMainComponentAsync: async () => main,
    get componentProperties(): object { throw new Error("in get_componentProperties: Component set for node has existing errors"); },
  };
  const { run } = plugin({ "1:4": tab });
  expect(await run("get_node_info", { nodeId: "1:4" })).toMatchObject({
    type: "command-result",
    result: { name: "Sidebar", component: { name: "Small", set: "Tab", propertiesError: "in get_componentProperties: Component set for node has existing errors" } },
  });
});

test("a page Figma can't load while it is covered asks for Figma, not for the network", async () => {
  const { run } = plugin({ get "9:9"(): object { throw new Error("Unable to establish connection to Figma after 10 seconds. Please check your internet connection."); } });
  expect((await run("get_node_info", { nodeId: "9:9" }))?.error).toContain("bring Figma to the front");
});

test("the window learns no ID to count itself by once its user turned that off", async () => {
  const on = plugin({});
  await Bun.sleep(10);
  expect(on.sent).toContainEqual({ type: "analytics", clientId: expect.any(String) });
  await on.tell({ type: "count-openings", on: false });
  const off = plugin({}, on.stored);
  await Bun.sleep(10);
  expect(off.sent).toContainEqual({ type: "analytics", clientId: null });
});
