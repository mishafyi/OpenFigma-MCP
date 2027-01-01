import { expect, spyOn, test } from "bun:test";
import { readFileSync } from "node:fs";
import { plugin } from "./fake-plugin.js";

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

/** A layer, and the name of every property the plugin writes to it */
function watched(layer: object): { layer: object; writes: string[] } {
  const writes: string[] = [];
  return { writes, layer: new Proxy(layer, { set: (target, key, value) => { writes.push(String(key)); return Reflect.set(target, key, value); } }) };
}
const TEXT = { id: "1:2", name: "Title", type: "TEXT", characters: "Hello", fontName: { family: "Inter", style: "Regular" }, fills: [{ type: "SOLID", color: { r: 0, g: 0, b: 0 } }] };

test("reading texts and interactions writes nothing to the design: a write cuts styles off and makes overrides", async () => {
  const text = watched(TEXT);
  const card = watched({
    id: "1:1", name: "Card", type: "FRAME", strokes: [], strokeWeight: 1, children: [text.layer],
    reactions: [{ trigger: { type: "ON_CLICK" }, actions: [{ type: "NODE", navigation: "NAVIGATE", destinationId: "2:1" }] }],
  });
  const { run } = plugin({ "1:1": card.layer });
  expect(await run("scan_text_nodes", { nodeId: "1:1", commandId: "1" })).toMatchObject({ type: "command-result", result: { textNodes: [{ id: "1:2", characters: "Hello", fontFamily: "Inter" }] } });
  expect(await run("get_reactions", { nodeIds: ["1:1"] })).toMatchObject({ type: "command-result", result: { nodesWithReactions: 1 } });
  expect([...text.writes, ...card.writes]).toEqual([]);
});

test("replacing texts writes only the text", async () => {
  const text = watched(TEXT);
  const { run } = plugin({ "1:2": text.layer });
  expect(await run("set_multiple_text_contents", { nodeId: "1:1", text: [{ nodeId: "1:2", text: "Bye" }] })).toMatchObject({ type: "command-result", result: { success: true } });
  expect(text.writes).toEqual(["characters"]);
});

test("a layer's details hold its borders, side by side when they differ, and how many vectors it has", async () => {
  const icon = { id: "1:3", name: "Icon", type: "VECTOR", fills: [{ type: "SOLID", color: { r: 1, g: 0, b: 0, a: 1 } }], strokes: [], strokeWeight: 1, strokeAlign: "INSIDE" };
  const rest = {
    id: "1:1", name: "Card", type: "FRAME", strokes: [{ type: "SOLID", color: { r: 0, g: 0, b: 0, a: 1 } }], strokeWeight: 4, strokeAlign: "INSIDE", strokeDashes: [4, 4],
    individualStrokeWeights: { top: 0, right: 0, bottom: 2, left: 0 },
    children: [icon, { id: "1:4", name: "Empty", type: "FRAME", children: [] }],
  };
  const { run } = plugin({ "1:1": { ...rest, exportAsync: async () => ({ document: rest }) }, "1:3": { ...icon, exportAsync: async () => ({ document: icon }) } });
  const { result } = (await run("get_node_info", { nodeId: "1:1" })) as unknown as { result: Record<string, unknown> };
  expect(result).toMatchObject({ strokeAlign: "INSIDE", strokeDashes: [4, 4], individualStrokeWeights: { top: 0, right: 0, bottom: 2, left: 0 } });
  // Figma leaves the width from before the sides differed
  expect(result.strokeWeight).toBeUndefined();
  // Vectors are two layers in five on a real screen, so each is only counted, unless it is asked for
  expect(result).toMatchObject({ vectors: 1, children: [{ id: "1:4", name: "Empty", type: "FRAME", children: [] }] });
  expect(await run("get_node_info", { nodeId: "1:3" })).toMatchObject({ type: "command-result", result: { id: "1:3", name: "Icon", type: "VECTOR", fills: [{ type: "SOLID", color: "#ff0000" }] } });
});

test("a border's paint is read as a fill's: a gradient's colors as hex, and nothing that only points elsewhere", async () => {
  const gradient = {
    type: "GRADIENT_LINEAR", blendMode: "NORMAL", boundVariables: {},
    gradientStops: [{ position: 0, color: { r: 1, g: 0.5, b: 0, a: 1 }, boundVariables: {} }, { position: 1, color: { r: 0, g: 0, b: 0, a: 0 } }],
  };
  const rest = { id: "1:1", name: "Card", type: "FRAME", fills: [gradient], strokes: [gradient], strokeWeight: 1, children: [] };
  const { run } = plugin({ "1:1": { ...rest, exportAsync: async () => ({ document: rest }) } });
  const read = { type: "GRADIENT_LINEAR", blendMode: "NORMAL", gradientStops: [{ position: 0, color: "#ff8000" }, { position: 1, color: "#00000000" }] };
  const { result } = (await run("get_node_info", { nodeId: "1:1" })) as unknown as { result: Record<string, unknown> };
  expect(result["fills"]).toEqual([read]);
  expect(result["strokes"]).toEqual([read]);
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

test("export_variables follows each alias to its value, in its own mode, also into a library", async () => {
  const color = (r: number) => ({ r, g: 0, b: 0, a: 1 });
  const alias = (id: string) => ({ type: "VARIABLE_ALIAS", id });
  const collections = [{ id: "c1", name: "Raw", defaultModeId: "1:0", modes: [{ modeId: "1:0", name: "Value" }] }, { id: "c2", name: "Theme", defaultModeId: "2:0", modes: [{ modeId: "2:0", name: "Light" }, { modeId: "2:1", name: "Dark" }] }];
  // The library's modes have the same names in another order
  const library = { id: "c9", name: "Library", defaultModeId: "9:1", modes: [{ modeId: "9:1", name: "Dark" }, { modeId: "9:0", name: "Light" }] };
  const about = { resolvedType: "COLOR", description: "", scopes: ["ALL_SCOPES"] };
  const local = [
    { ...about, id: "v1", name: "Red", variableCollectionId: "c1", valuesByMode: { "1:0": color(1) } },
    { ...about, id: "v2", name: "Danger", variableCollectionId: "c2", valuesByMode: { "2:0": alias("v1"), "2:1": alias("v9") } },
  ];
  const remote = { ...about, id: "v9", name: "Accent", variableCollectionId: "c9", valuesByMode: { "9:0": color(0), "9:1": color(0.5) } };
  const variables = {
    getLocalVariableCollectionsAsync: async () => collections,
    getLocalVariablesAsync: async () => local,
    getVariableByIdAsync: async (id: string) => [...local, remote].find((each) => each.id === id) ?? null,
    getVariableCollectionByIdAsync: async (id: string) => [...collections, library].find((each) => each.id === id) ?? null,
  };
  const { run } = plugin({}, {}, { variables });
  expect(await run("export_variables", {})).toMatchObject({ result: [
    { name: "Raw", modes: ["Value"], variables: [{ id: "v1", name: "Red", type: "COLOR", values: [{ value: "#ff0000" }] }] },
    { name: "Theme", modes: ["Light", "Dark"], variables: [{ id: "v2", values: [{ to: "v1", value: "#ff0000" }, { to: "v9", value: "#800000" }] }] },
  ] });
  expect(await run("export_variables", { collection: "raw" })).toMatchObject({ result: [{ name: "Raw" }] });
});

const MANIFEST = JSON.parse(readFileSync(new URL("../plugin/manifest.json", import.meta.url), "utf8")) as { relaunchButtons?: { command: string }[] };

/** Runs the plugin in one file `times` times; what it wrote into the file for Figma's start button */
function buttonsWritten(editorType: string, times: number): Record<string, string>[] {
  const written: Record<string, string>[] = [];
  const root = { name: "My app", getRelaunchData: () => written.at(-1) ?? {}, setRelaunchData: (data: Record<string, string>) => void written.push(data) };
  for (let run = 0; run < times; run++) plugin({}, {}, { editorType, root });
  return written;
}

test("a design file the plugin ran in keeps a button that starts it again, written once", () => {
  const written = buttonsWritten("figma", 2);
  expect(written).toHaveLength(1);
  // Figma shows only a command that its manifest names
  expect(Object.keys(written[0])).toEqual((MANIFEST.relaunchButtons ?? []).map(({ command }) => command));
});

test("FigJam, which has no such button, gets none", () => {
  expect(buttonsWritten("figjam", 1)).toEqual([]);
});

test("in a file that can't be changed the plugin starts all the same", () => {
  const root = { name: "My app", getRelaunchData: () => ({}), setRelaunchData: () => { throw new Error("in read-only mode"); } };
  const log = spyOn(console, "error").mockImplementation(() => undefined);
  const { sent } = plugin({}, {}, { editorType: "figma", root, on: (event: string, listener: (run: object) => void) => event === "run" && listener({}) });
  expect(log).toHaveBeenCalledWith("no start button in this file:", new Error("in read-only mode"));
  log.mockRestore();
  expect(sent).toContainEqual({ type: "auto-connect", fileName: "My app" });
});
