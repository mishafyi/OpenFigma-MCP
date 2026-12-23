// Checks OpenFigma's design-system tools against a real kit file, the user's copy of Apple's iOS and iPadOS 27 kit,
// with the OpenFigma plugin running in it. Usage: bun scripts/check-design-system.ts <file link> [check name …]
import assert from "node:assert/strict";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { ErrorCode, McpError } from "@modelcontextprotocol/sdk/types.js";

const SERVER = fileURLToPath(new URL("../src/server/server.ts", import.meta.url));
const BUILT = fileURLToPath(new URL("../dist/server.js", import.meta.url));
const ROOT = fileURLToPath(new URL("..", import.meta.url));

type ListedVariant = { id: string; name: string; description?: string; link?: string };
type Listed = ListedVariant & { type: "COMPONENT" | "COMPONENT_SET"; variants?: ListedVariant[] };
type Listing = Array<{ page: string; components: Listed[] }>;
type Style = { id: string; name: string; description?: string; link?: string };

async function connect(entry: string): Promise<Client> {
  const client = new Client({ name: "check-design-system", version: "1.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [entry], stderr: "ignore" }));
  return client;
}

async function call(client: Client, name: string, args: Record<string, unknown>): Promise<string> {
  const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 300_000 });
  return (result.content as { text?: string }[]).map((content) => content.text ?? "").join("\n");
}

// True when the server rejects the arguments or the tool reports an error.
async function fails(client: Client, name: string, args: Record<string, unknown>): Promise<boolean> {
  try {
    const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 300_000 });
    return result.isError === true;
  } catch (error) {
    if (error instanceof McpError && error.code === ErrorCode.InvalidParams) return true;
    throw error;
  }
}

function parse<T>(text: string): T {
  try {
    return JSON.parse(text) as T;
  } catch (error) {
    throw new assert.AssertionError({ message: `Expected JSON (${(error as Error).message}), got: ${text.slice(0, 300)}` });
  }
}

async function componentsByPage(client: Client): Promise<{ raw: string; pages: Listing }> {
  const raw = await call(client, "get_components_by_page", {});
  return { raw, pages: parse<{ pages: Listing }>(raw).pages };
}

function findComponent(pages: Listing, page: string, name: string): Listed {
  const found = pages.find((each) => each.page === page)?.components.find((each) => each.name === name);
  if (!found) throw new assert.AssertionError({ message: `${name} is not listed on the ${page} page` });
  return found;
}

async function styleByName(client: Client, kind: "colors" | "texts", name: string): Promise<Style> {
  const styles = parse<Record<"colors" | "texts", Style[]>>(await call(client, "get_styles", {}));
  const found = styles[kind].find((each) => each.name === name);
  if (!found) throw new assert.AssertionError({ message: `No ${kind} style named ${name}` });
  return found;
}

async function checkComponentListing(client: Client): Promise<void> {
  const { raw, pages } = await componentsByPage(client);
  // Under Claude Code's 25,000-token cap on MCP output (about 4 characters a token); past 50,000 characters it
  // saves the result to a file that Claude reads, which the linked kit's listing does.
  assert.ok(raw.length < 100_000, `listing is ${raw.length} characters`);
  assert.equal(findComponent(pages, "Toggles", "Toggle - Switch").type, "COMPONENT_SET");
  findComponent(pages, "Buttons", "Button - Liquid Glass - Text");
  assert.match(findComponent(pages, "Examples", "Examples/Alert").description ?? "", /light and dark/, "descriptions are listed");
  assert.ok(!pages.some((p) => p.components.some((c) => c.id === "10456:1252")), "variants are left out");
  assert.equal((await styleByName(client, "texts", "Body/Regular")).name, "Body/Regular");
}

const SET_URI = "https://example.com/openfigma-check/set";
const STYLE_URI = "https://example.com/openfigma-check/style";

type LinkResult = { id: string; ok: true; name: string } | { id: string; ok: false; error: string };

async function setLinks(client: Client, links: Array<{ id: string; uri: string }>): Promise<LinkResult[]> {
  return parse<{ results: LinkResult[] }>(await call(client, "set_documentation_links", { links })).results;
}

async function pageId(client: Client, name: string): Promise<string> {
  const info = parse<{ pages: { id: string; name: string }[] }>(await call(client, "get_document_info", {}));
  const page = info.pages.find((each) => each.name === name);
  if (!page) throw new assert.AssertionError({ message: `No page named ${name}` });
  return page.id;
}

async function toggleSet(client: Client): Promise<Listed> {
  return findComponent((await componentsByPage(client)).pages, "Toggles", "Toggle - Switch");
}

async function checkDocumentationLinks(client: Client): Promise<void> {
  const set = await toggleSet(client);
  const style = await styleByName(client, "texts", "Body/Regular");
  try {
    const results = await setLinks(client, [
      { id: set.id, uri: SET_URI },
      { id: style.id, uri: STYLE_URI },
      { id: await pageId(client, "Toggles"), uri: SET_URI },
      { id: "0:0", uri: SET_URI },
      { id: "999999:999999", uri: SET_URI },
    ]);
    assert.deepEqual(results.map((result) => result.ok), [true, true, false, false, false], "only components and styles take links");
    assert.equal((await toggleSet(client)).link, SET_URI);
    assert.equal((await styleByName(client, "texts", "Body/Regular")).link, STYLE_URI);
    const invalid = [{ id: set.id, uri: "" }, { id: style.id, uri: "not a link" }];
    assert.ok(await fails(client, "set_documentation_links", { links: invalid }), "an invalid link is rejected");
    assert.equal((await toggleSet(client)).link, SET_URI, "nothing is written when one link is invalid");
  } finally {
    const restored = await setLinks(client, [{ id: set.id, uri: set.link ?? "" }, { id: style.id, uri: style.link ?? "" }]);
    assert.ok(restored.every((result) => result.ok), "the links are put back");
  }
}

const VARIANT_URI = "https://example.com/openfigma-check/variant";

type Info = {
  id: string;
  name: string;
  type: string;
  children?: Info[];
  component?: { id: string; name?: string; set?: string; description?: string; link?: string; properties?: Record<string, string | boolean> };
  styles?: Record<string, string>;
  textStyles?: Array<{ start: number; end: number; name: string }>;
  variables?: Record<string, string | string[]>;
  layout?: Record<string, unknown>;
  inferredLayout?: Record<string, unknown>;
  visible?: boolean;
  rectangleCornerRadii?: number[];
};

async function nodeInfo(client: Client, nodeId: string): Promise<Info> {
  return parse<Info>(await call(client, "get_node_info", { nodeId }));
}

// The ID in a create tool's result: "… with ID: 1:2" or JSON with "id":"1:2".
function createdId(text: string): string {
  const id = /(?:ID: |"id":")(\d+:\d+)/.exec(text)?.[1];
  if (!id) throw new assert.AssertionError({ message: `No node ID in: ${text.slice(0, 300)}` });
  return id;
}

async function create(client: Client, tool: string, args: Record<string, unknown>): Promise<string> {
  return createdId(await call(client, tool, args));
}

async function checkNodeFacts(client: Client): Promise<void> {
  const set = await toggleSet(client);
  const variant = (await nodeInfo(client, set.id)).children?.[0];
  if (!variant) throw new assert.AssertionError({ message: "Toggle - Switch has no variants" });
  const variantLink = set.variants?.find((each) => each.id === variant.id)?.link ?? "";
  const scratch = await create(client, "create_frame", { x: -40000, y: -40000, width: 600, height: 400, name: "openfigma-check" });
  try {
    const instance = await create(client, "create_component_instance", { componentId: variant.id, x: 0, y: 0, parentId: scratch });
    await setLinks(client, [{ id: set.id, uri: SET_URI }]);
    const component = (await nodeInfo(client, instance)).component;
    assert.equal(component?.set, "Toggle - Switch");
    assert.equal(component?.name, variant.name);
    assert.equal(component?.link, SET_URI);
    for (const [name, value] of variant.name.split(", ").map((pair) => pair.split("="))) {
      assert.equal(component?.properties?.[name], value, `property ${name}`);
    }
    await setLinks(client, [{ id: variant.id, uri: VARIANT_URI }]);
    assert.equal((await nodeInfo(client, instance)).component?.link, VARIANT_URI, "the variant's link wins");
    await setLinks(client, [{ id: variant.id, uri: "" }]);
    assert.equal((await nodeInfo(client, instance)).component?.link, SET_URI, "without its own link, the set's shows");

    const text = await create(client, "create_text", { x: 0, y: 100, text: "Check", parentId: scratch });
    assert.equal((await nodeInfo(client, text)).textStyles, undefined);
    const body = await styleByName(client, "texts", "Body/Regular");
    await call(client, "apply_style", { nodeId: text, styleId: body.id, kind: "TEXT" });
    assert.deepEqual((await nodeInfo(client, text)).textStyles, [{ start: 0, end: 5, name: "Body/Regular" }]);

    const hidden = await create(client, "create_rectangle", { x: 0, y: 300, width: 40, height: 40, parentId: scratch });
    assert.equal((await nodeInfo(client, hidden)).visible, undefined, "a visible layer isn't marked");
    await call(client, "set_node_properties", { nodeId: hidden, visible: false });
    assert.equal((await nodeInfo(client, hidden)).visible, false, "a hidden layer is marked");

    const corners = await create(client, "create_rectangle", { x: 60, y: 300, width: 40, height: 40, parentId: scratch });
    await call(client, "set_corner_radius", { nodeId: corners, radius: 16, corners: [true, false, true, false] });
    assert.deepEqual((await nodeInfo(client, corners)).rectangleCornerRadii, [16, 0, 16, 0], "per-corner radii are reported");

    const filled = await create(client, "create_rectangle", { x: 0, y: 200, width: 40, height: 40, parentId: scratch });
    const blue = await styleByName(client, "colors", "Colors/Blue");
    await call(client, "apply_style", { nodeId: filled, styleId: blue.id, kind: "FILL" });
    assert.ok(Object.values((await nodeInfo(client, filled)).styles ?? {}).includes("Colors/Blue"), "fill style name");

    const bound = await create(client, "create_rectangle", { x: 60, y: 200, width: 40, height: 40, parentId: scratch });
    await call(client, "bind_color_variable", { nodeId: bound, property: "fills", variableName: "Labels/Primary", collection: "Color Scheme" });
    assert.deepEqual((await nodeInfo(client, bound)).variables?.fills, ["Color Scheme/Labels/Primary"]);

    const auto = await create(client, "create_frame", { x: 100, y: 0, width: 200, height: 200, name: "auto", parentId: scratch });
    await call(client, "set_layout_mode", { nodeId: auto, layoutMode: "VERTICAL" });
    await call(client, "set_item_spacing", { nodeId: auto, itemSpacing: 12 });
    await call(client, "set_padding", { nodeId: auto, paddingTop: 8 });
    const autoInfo = await nodeInfo(client, auto);
    assert.equal(autoInfo.layout?.layoutMode, "VERTICAL");
    assert.equal(autoInfo.layout?.itemSpacing, 12);
    assert.equal(autoInfo.layout?.paddingTop, 8);
    assert.equal(autoInfo.inferredLayout, undefined);
    const child = await create(client, "create_rectangle", { x: 0, y: 0, width: 40, height: 40, parentId: auto });
    assert.equal((await nodeInfo(client, child)).layout, undefined, "default layout values are left out");

    const loose = await create(client, "create_frame", { x: 350, y: 0, width: 100, height: 200, name: "loose", parentId: scratch });
    await create(client, "create_rectangle", { x: 0, y: 0, width: 50, height: 50, parentId: loose });
    await create(client, "create_rectangle", { x: 0, y: 60, width: 50, height: 50, parentId: loose });
    const looseInfo = await nodeInfo(client, loose);
    assert.equal(looseInfo.inferredLayout?.layoutMode, "VERTICAL");
    assert.equal(looseInfo.inferredLayout?.itemSpacing, 10);
  } finally {
    await call(client, "delete_node", { nodeId: scratch });
    const restored = await setLinks(client, [{ id: set.id, uri: set.link ?? "" }, { id: variant.id, uri: variantLink }]);
    assert.ok(restored.every((result) => result.ok), "the links are put back");
  }
}

async function timedNodeInfo(client: Client, nodeId: string): Promise<{ ms: number; chars: number }> {
  const started = performance.now();
  const text = await call(client, "get_node_info", { nodeId });
  const ms = Math.round(performance.now() - started);
  assert.ok(text.startsWith("{"), `get_node_info ${nodeId} failed after ${ms} ms: ${text.slice(0, 200)}`);
  return { ms, chars: text.length };
}

// Runs first, so right after the plugin reloads it measures a cold start: kit pages not yet loaded.
async function checkScreens(client: Client): Promise<void> {
  const a1 = await timedNodeInfo(client, "12417:27389");
  const keyboard = await timedNodeInfo(client, "12740:23934");
  console.log(`  A1: ${a1.chars} characters in ${a1.ms} ms; Examples/Keyboard: ${keyboard.chars} characters in ${keyboard.ms} ms`);
  assert.ok(a1.ms < 5000, `A1 took ${a1.ms} ms`);
  assert.ok(a1.chars < 50_000, `A1 is ${a1.chars} characters`);
  assert.ok(keyboard.ms < 30_000, `Examples/Keyboard took ${keyboard.ms} ms, past the server's 30 s timeout`);
}

async function firstVariant(client: Client, set: Listed): Promise<Info> {
  const variant = (await nodeInfo(client, set.id)).children?.[0];
  if (!variant) throw new assert.AssertionError({ message: `${set.name} has no variants` });
  return variant;
}

async function checkVariantLinks(client: Client): Promise<void> {
  const set = await toggleSet(client);
  const variant = await firstVariant(client, set);
  const before = set.variants?.find((each) => each.id === variant.id)?.link ?? "";
  try {
    await setLinks(client, [{ id: variant.id, uri: VARIANT_URI }]);
    const listed = (await toggleSet(client)).variants?.find((each) => each.id === variant.id);
    assert.equal(listed?.link, VARIANT_URI, "a variant's own link is listed under its set");
    await setLinks(client, [{ id: variant.id, uri: "" }]);
    const cleared = (await toggleSet(client)).variants?.find((each) => each.id === variant.id);
    assert.equal(cleared, undefined, "a variant with no link or description of its own isn't listed");
  } finally {
    const restored = await setLinks(client, [{ id: variant.id, uri: before }]);
    assert.ok(restored.every((result) => result.ok), "the variant's link is put back");
  }
}

// A deleted set's instances keep its name: the export still knows it, while the deleted main component has no parent.
async function checkDeletedMain(client: Client): Promise<void> {
  const set = await toggleSet(client);
  const scratch = await create(client, "create_frame", { x: -40000, y: -39000, width: 200, height: 200, name: "openfigma-check" });
  let clone = "";
  try {
    clone = await create(client, "clone_node", { nodeId: set.id, x: -40000, y: -38500 });
    const variant = (await nodeInfo(client, clone)).children?.[0];
    if (!variant) throw new assert.AssertionError({ message: "The cloned set has no variants" });
    const instance = await create(client, "create_component_instance", { componentId: variant.id, x: 0, y: 0, parentId: scratch });
    await call(client, "delete_node", { nodeId: clone });
    clone = "";
    const component = (await nodeInfo(client, instance)).component;
    assert.equal(component?.name, variant.name);
    assert.equal(component?.set, "Toggle - Switch", "the set's name survives the set's deletion");
  } finally {
    if (clone) await call(client, "delete_node", { nodeId: clone });
    await call(client, "delete_node", { nodeId: scratch });
  }
}

function build(): void {
  assert.equal(Bun.spawnSync(["bun", "run", "build"], { cwd: ROOT }).exitCode, 0, "the build succeeds");
}

// Figma throws some errors as plain strings, such as a font it can't load; the message must still come through.
async function checkFigmaErrors(client: Client): Promise<void> {
  const scratch = await create(client, "create_frame", { x: -40000, y: -39000, width: 200, height: 200, name: "openfigma-check" });
  try {
    const text = await call(client, "create_text", { x: 0, y: 0, text: "x", fontFamily: "NoSuchFont123", fontStyle: "Regular", parentId: scratch });
    assert.doesNotMatch(text, /Error executing command/, "Figma's message isn't hidden");
    assert.match(text, /NoSuchFont123/, `the message names the font: ${text}`);
  } finally {
    await call(client, "delete_node", { nodeId: scratch });
  }
}

// get_reactions returns its data alone, with no instruction to the agent appended.
async function checkReactions(client: Client): Promise<void> {
  const scratch = await create(client, "create_frame", { x: -40000, y: -39000, width: 200, height: 200, name: "openfigma-check" });
  try {
    const result = await client.callTool({ name: "get_reactions", arguments: { nodeIds: [scratch] } }, undefined, { timeout: 300_000 });
    const content = result.content as { text?: string }[];
    assert.equal(content.length, 1, "one result: the reactions");
    assert.equal((parse<{ nodesWithReactions: number }>(content[0].text ?? "")).nodesWithReactions, 0);
  } finally {
    await call(client, "delete_node", { nodeId: scratch });
  }
}

// No tool sets min or max sizes, so this uses a kit layer that has one: the Sidebar's Button Group.
async function checkLayoutLimits(client: Client): Promise<void> {
  assert.equal((await nodeInfo(client, "5553:39605")).layout?.minWidth, 44, "min and max sizes are reported");
}

// A batch of links reports progress, so a long one doesn't time out while the plugin is still writing. Uses its own
// session, whose server log it reads.
async function checkLinkProgress(): Promise<void> {
  const transport = new StdioClientTransport({ command: process.execPath, args: [SERVER], stderr: "pipe" });
  let log = "";
  transport.stderr?.on("data", (chunk: Buffer) => {
    log += chunk.toString();
  });
  const session = new Client({ name: "check-design-system", version: "1.0.0" });
  await session.connect(transport);
  try {
    assert.match(await call(session, "join_channel", { channel: fileLink }), /^Working on /);
    const set = await toggleSet(session);
    await setLinks(session, [{ id: set.id, uri: set.link ?? "" }]);
    assert.match(log, /Progress.*set_documentation_links/, "the plugin reports progress while writing links");
  } finally {
    await session.close();
  }
}

// A copy of the built server, in a package with a decoy kits/ folder beside it, must use its own kits/ folder.
async function checkKitsLookup(): Promise<void> {
  build();
  const root = mkdtempSync(join(tmpdir(), "openfigma-kits-"));
  try {
    const pkg = join(root, "pkg");
    mkdirSync(join(pkg, "dist"), { recursive: true });
    mkdirSync(join(pkg, "kits"));
    mkdirSync(join(root, "kits"));
    copyFileSync(BUILT, join(pkg, "dist", "server.js"));
    symlinkSync(join(ROOT, "node_modules"), join(pkg, "node_modules"));
    const session = await connect(join(pkg, "dist", "server.js"));
    try {
      const kits = /`(.+?)`/.exec(session.getInstructions() ?? "")?.[1] ?? "";
      assert.equal(realpathSync(kits), realpathSync(join(pkg, "kits")), "the package's own kits/ folder wins");
    } finally {
      await session.close();
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// Needs no Figma: both the source and the built server must point their instructions at the kit guides.
async function checkInstructions(): Promise<void> {
  build();
  for (const entry of [SERVER, BUILT]) {
    const session = await connect(entry);
    try {
      const kits = /^Design-system guides are in `(.+?)`, one Markdown file per kit\./.exec(session.getInstructions() ?? "")?.[1];
      assert.ok(kits, `${entry} gives no design-system instructions`);
      assert.ok(existsSync(kits), `${kits} exists`);
      assert.ok(existsSync(join(kits, "ios-ipados-27.md")), `${kits} has the iOS kit guide`);
    } finally {
      await session.close();
    }
  }
}

const [fileLink] = process.argv.slice(2);
if (!fileLink) {
  console.error("Usage: bun scripts/check-design-system.ts <file link> [check name …]");
  process.exit(1);
}
const client = await connect(SERVER);
try {
  assert.match(await call(client, "join_channel", { channel: fileLink }), /^Working on /);
  const checks: Array<(client: Client) => Promise<void>> = [
    checkScreens,
    checkComponentListing,
    checkDocumentationLinks,
    checkVariantLinks,
    checkNodeFacts,
    checkLayoutLimits,
    checkFigmaErrors,
    checkReactions,
    checkDeletedMain,
    checkLinkProgress,
    checkInstructions,
    checkKitsLookup,
  ];
  // Names after the link run only those checks.
  const only = process.argv.slice(3);
  for (const check of checks.filter((each) => only.length === 0 || only.includes(each.name))) {
    await check(client);
    console.log(`OK: ${check.name}`);
  }
} finally {
  await client.close();
}
process.exit(0);
