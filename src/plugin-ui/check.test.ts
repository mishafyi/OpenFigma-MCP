import { expect, test } from "bun:test";
import { plugin } from "./fake-plugin.js";

interface Layer { id: string; type: string; name: string; parent?: Layer; children?: Layer[]; [key: string]: unknown }
const white = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
interface Box { x: number; y: number; width: number; height: number }
const box = (x: number, y: number, width: number, height: number) => ({ absoluteBoundingBox: { x, y, width, height }, absoluteRenderBounds: { x, y, width, height } });
/** What Figma says a layer renders is already cut by the frames around it */
function cutBy(frame: Box, layers: readonly Layer[]): void {
  for (const each of layers) {
    const at = each["absoluteRenderBounds"] as Box | null;
    const [x, y] = at ? [Math.max(at.x, frame.x), Math.max(at.y, frame.y)] : [0, 0];
    const [width, height] = at ? [Math.min(at.x + at.width, frame.x + frame.width) - x, Math.min(at.y + at.height, frame.y + frame.height) - y] : [0, 0];
    each["absoluteRenderBounds"] = width > 0 && height > 0 ? { x, y, width, height } : null;
    cutBy(frame, each.children ?? []);
  }
}
let count = 0;
const layer = (type: string, name: string, at: readonly [number, number, number, number], more: object = {}, children: Layer[] = []): Layer => {
  const made: Layer = { id: `1:${++count}`, type, name, visible: true, opacity: 1, fills: [], effects: [], ...box(...at), ...more, ...(type === "TEXT" ? { characters: name, textAutoResize: "WIDTH_AND_HEIGHT" } : { children }) };
  for (const child of children) child.parent = made;
  if (made["clipsContent"]) cutBy(made["absoluteBoundingBox"] as Box, children);
  return made;
};
const text = (name: string, x: number, y: number, width: number, height = 20, more: object = {}): Layer => ({ ...layer("TEXT", name, [x, y, width, height]), ...more });
const screen = (...children: Layer[]): Layer => layer("FRAME", "Screen", [0, 0, 400, 800], { clipsContent: true, fills: white }, children);

/** What the plugin's check says of a screen: the kind of each problem with the text it is about */
async function check(root: Layer): Promise<readonly string[]> {
  const { result, error } = ((await plugin({ [root.id]: root }).run("check_design", { nodeIds: [root.id] })) ?? {}) as { result?: { problems: { kind: string; text: string; over?: { text: string } }[] }[]; error?: string };
  if (error) throw new Error(error);
  return (result ?? []).flatMap(({ problems }) => problems.map(({ kind, text: said, over }) => `${kind}: ${said}${over ? ` / ${over.text}` : ""}`));
}

test("a text printed over another one is found, and neighbors that only touch are not", async () => {
  expect(await check(screen(text("On-trail directions", 20, 100, 160), text("New", 150, 102, 40)))).toEqual(["over: New / On-trail directions"]);
  expect(await check(screen(text("Title", 20, 100, 160), text("Subtitle", 20, 119, 160)))).toEqual([]);
});

test("what a sheet covers isn't an overlap, and what a see-through layer covers is", async () => {
  const under = (): Layer => text("Lake trail", 20, 500, 100);
  const sheet = (more: object): Layer => layer("FRAME", "Sheet", [0, 400, 400, 400], { fills: white, ...more }, [text("Directions", 30, 502, 90)]);
  expect(await check(screen(under(), sheet({})))).toEqual([]);
  expect(await check(screen(under(), sheet({ fills: [], effects: [{ type: "GLASS", visible: true }] })))).toEqual([]);
  expect(await check(screen(under(), sheet({ fills: [] })))).toEqual(["over: Directions / Lake trail"]);
  expect(await check(screen(under(), sheet({ opacity: 0.4 })))).toEqual(["over: Directions / Lake trail"]);
});

test("a text cut at the side is found, also inside a button", async () => {
  expect(await check(screen(text("A title far too long for the phone", 200, 40, 260)))).toEqual(["cut: A title far too long for the phone"]);
  const button = layer("FRAME", "Button", [20, 40, 100, 44], { clipsContent: true, fills: white }, [text("Download everything", 30, 50, 150)]);
  expect(await check(screen(button))).toEqual(["cut: Download everything"]);
});

test("a badge that a card cuts off is found by its text", async () => {
  const badge = (x: number): Layer => layer("FRAME", "Badge", [x, 100, 120, 28], { fills: white }, [text("Transition state", x + 10, 104, 90)]);
  const card = (x: number): Layer => layer("FRAME", "Card", [20, 80, 360, 300], { clipsContent: true, fills: white }, [badge(x)]);
  expect(await check(screen(card(275)))).toEqual(["cut: Transition state"]);
  expect(await check(screen(card(240)))).toEqual([]);
});

test("a list row swiped aside is as it should be", async () => {
  const row = layer("FRAME", "Row", [0, 260, 400, 60], { clipsContent: true }, [
    layer("FRAME", "Content", [-240, 260, 400, 60], { fills: white }, [text("Quiet for 2 weeks", -160, 280, 170)]),
    layer("INSTANCE", "Hide", [250, 260, 60, 60], { fills: white }, [text("Hide", 262, 290, 30)]),
  ]);
  expect(await check(screen(row))).toEqual([]);
});

test("a box wider than its text isn't a cut text", async () => {
  expect(await check(screen(text("Short", 300, 40, 260, 20, { textAutoResize: "HEIGHT", absoluteRenderBounds: { x: 300, y: 40, width: 50, height: 20 } })))).toEqual([]);
});

test("a row that runs off the screen is as it should be, and so is a frame that scrolls", async () => {
  const chip = (name: string, x: number): Layer => layer("FRAME", name, [x, 60, 120, 32], { fills: white }, [text(name, x + 10, 66, 100)]);
  expect(await check(screen(layer("FRAME", "Chips", [0, 60, 520, 32], {}, [chip("Lakes", 20), chip("Peaks", 150), chip("Waterfalls", 330)])))).toEqual([]);
  expect(await check(screen(layer("FRAME", "Tabs", [0, 60, 520, 32], {}, [text("Lakes", 20, 60, 100), text("Peaks", 150, 60, 100), text("Waterfalls", 330, 60, 100)])))).toEqual([]);
  const scrolling = layer("FRAME", "Scrolls", [0, 60, 400, 100], { clipsContent: true, overflowDirection: "HORIZONTAL" }, [text("Wide", 350, 60, 100)]);
  expect(await check(screen(scrolling))).toEqual([]);
  // An icon beside the text doesn't make a row of it
  expect(await check(screen(layer("FRAME", "Line", [0, 60, 520, 24], {}, [layer("VECTOR", "Icon", [20, 60, 24, 24]), text("Far too long a line", 60, 60, 420)])))).toEqual(["cut: Far too long a line"]);
});

test("a text that runs out of its own box is found, and hidden texts are left alone", async () => {
  expect(await check(screen(text("Three lines in a box for one", 20, 40, 100, 20, { textAutoResize: "NONE", absoluteRenderBounds: { x: 20, y: 40, width: 100, height: 60 } })))).toEqual(["taller: Three lines in a box for one"]);
  // A shadow counts as rendered too
  expect(await check(screen(text("Calendar", 20, 40, 60, 12, { textAutoResize: "NONE", effects: [{ type: "DROP_SHADOW", visible: true }], absoluteRenderBounds: { x: 0, y: 20, width: 100, height: 57 } })))).toEqual([]);
  expect(await check(screen(text("Hidden", 20, 40, 100, 20, { visible: false }), layer("GROUP", "Faded", [20, 40, 100, 20], { opacity: 0 }, [text("Faded", 20, 40, 100)]), text("Shown", 20, 40, 100)))).toEqual([]);
});
