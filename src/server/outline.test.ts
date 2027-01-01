import { expect, test } from "bun:test";
import { sessionWithFigma } from "./fake-figma.js";
import { outlineOf } from "./outline.js";

const box = (x: number, y: number, width: number, height: number) => ({ absoluteBoundingBox: { x, y, width, height } });

const screen = {
  id: "1:1", name: "Settings", type: "FRAME", ...box(100, 200, 402, 874), cornerRadius: 55,
  fills: [{ type: "SOLID", blendMode: "NORMAL", color: "#f2f2f7" }], variables: { fills: ["Color Scheme/Backgrounds/Secondary"] },
  children: [
    {
      id: "1:2", name: "Status Bar", type: "INSTANCE", ...box(100, 200, 402, 62),
      component: { id: "9:9", name: "Theme=Light", set: "Status bar", link: "https://developer.apple.com/design/status-bars", properties: { "Time#12:3": "9:41", Theme: "Light" } },
      children: [{ id: "I1:2;5:6", name: "Time", type: "TEXT", ...box(120, 220, 40, 20), characters: "9:41" }],
    },
    {
      id: "1:3", name: "Card", type: "FRAME", ...box(116, 300, 370, 120), cornerRadius: 12, opacity: 0.5,
      layout: { layoutMode: "VERTICAL", itemSpacing: 8, paddingTop: 16, paddingRight: 24, paddingBottom: 16, paddingLeft: 24, counterAxisAlignItems: "CENTER", layoutSizingVertical: "HUG" },
      strokes: [{ type: "SOLID", color: "#e5e5ea" }], strokeWeight: 1, strokeAlign: "INSIDE",
      effects: [{ type: "DROP_SHADOW", visible: true, color: "#00000026", offset: { x: 0, y: 2 }, radius: 8, spread: 0 }],
      children: [
        {
          id: "1:4", name: "Title", type: "TEXT", ...box(140, 316, 322, 22), characters: "Offline maps", layout: { layoutSizingHorizontal: "FILL", layoutSizingVertical: "HUG" },
          fills: [{ type: "SOLID", color: "#000000" }], style: { fontFamily: "SF Pro", fontStyle: "Semibold", fontWeight: 590, fontSize: 17, lineHeightPx: 22, textAlignHorizontal: "CENTER" },
          textStyles: [{ start: 0, end: 12, name: "Body/Emphasized" }],
        },
        { id: "1:5", name: "Hidden", type: "TEXT", visible: false, characters: "no" },
        { id: "1:6", name: "Arrow", type: "FRAME", ...box(140, 346, 24, 24), vectors: 2, children: [] },
      ],
    },
  ],
};

test("a screen becomes one line per layer, with names for colors, styles and components", () => {
  expect(outlineOf([screen])).toBe(`frame "Settings" #1:1 402×874 · fill #f2f2f7 Color Scheme/Backgrounds/Secondary · r55
  instance "Status Bar" #1:2 402×62 at 0,0 · component Status bar (Time: 9:41, Theme: Light) · docs https://developer.apple.com/design/status-bars · says "9:41"
  frame "Card" #1:3 370×hug(120) at 16,100 · column gap 8 pad 16 24 align center · stroke 1 #e5e5ea · r12 · shadow(0 2 8 #00000026) · opacity 50%
    text "Title" #1:4 fill(322)×hug(22) · "Offline maps" · 17/22 SF Pro Semibold · Body/Emphasized · fill #000000 · center
    frame "Arrow" #1:6 24×24 · drawn (2 vectors)`);
});

test("an instance asked for by itself is opened, and what is in it as an instance stays closed", () => {
  const [button] = screen.children;
  expect(outlineOf([{ ...button, children: [...(button?.children ?? []), { id: "I1:2;7:7", name: "Icon", type: "INSTANCE", ...box(400, 220, 20, 20), component: { id: "8:8", name: "Battery" }, children: [] }] }]))
    .toContain(`\n  text "Time" 40×20 at 20,20 · "9:41"\n  instance "Icon" #I1:2;7:7 20×20 at 300,20 · component Battery`);
});

test("a text layer named by its text says it once", () => {
  const text = (name: string, characters: string) => ({ id: "4:1", name, type: "TEXT", ...box(0, 0, 40, 20), characters });
  expect(outlineOf([text("Start of route", "Start of route")])).toBe('text "Start of route" #4:1 40×20');
  expect(outlineOf([text("Two lines", "Two\nlines")])).toBe('text "Two\\nlines" #4:1 40×20');
  expect(outlineOf([text("Title", "Start of route")])).toBe('text "Title" #4:1 40×20 · "Start of route"');
});

test("a text Figma gives no size for says what it has", () => {
  expect(outlineOf([{ id: "5:1", name: "Title", type: "TEXT", ...box(0, 0, 40, 20), characters: "Mixed", style: { fontFamily: "Inter", fontStyle: "Bold" } }])).toBe('text "Title" #5:1 40×20 · "Mixed" · Inter Bold');
});

test("gradients, pictures, several radii and strokes of single sides are said in short", () => {
  const layer = {
    id: "2:1", name: "Hero", type: "RECTANGLE", ...box(0, 0, 10, 10), rectangleCornerRadii: [8, 8, 0, 0], individualStrokeWeights: { top: 0, right: 0, bottom: 1, left: 0 }, strokeAlign: "OUTSIDE",
    fills: [{ type: "IMAGE", scaleMode: "FILL" }, { type: "GRADIENT_LINEAR", gradientStops: [{ position: 0, color: "#000000" }, { position: 1, color: "#00000000" }] }, { type: "SOLID", color: "#ffffff", visible: false }],
    strokes: [{ type: "SOLID", color: "#112233", opacity: 0.4 }],
  };
  expect(outlineOf([layer])).toBe(`rectangle "Hero" #2:1 10×10 · fill image, gradient(#000000 → #00000000) · stroke 0 0 1 0 #112233/40% outside · r8 8 0 0`);
});

test("a page too long to read is cut, and says how to go on", () => {
  const rows = Array.from({ length: 2000 }, (_, index) => ({ id: `3:${index}`, name: "Row", type: "FRAME", ...box(0, index, 1, 1) }));
  const lines = outlineOf([{ id: "3:x", name: "Long", type: "FRAME", ...box(0, 0, 1, 2000), children: rows }]).split("\n");
  expect(lines.length).toBe(1501);
  expect(lines.at(-1)).toBe("… 501 more layers. Ask for a frame above by its #ID to read on.");
});

test("get_outline reads the layers it is given, or the selection", async () => {
  const { call, commands, close } = await sessionWithFigma({
    get_node_info: ({ nodeId }) => ({ id: nodeId, name: `Layer ${nodeId}`, type: "FRAME", ...box(0, 0, 10, 20) }),
    read_my_design: () => [{ nodeId: "7:7", document: { id: "7:7", name: "Selected", type: "FRAME", ...box(0, 0, 5, 5) } }],
  });
  try {
    expect((await call("get_outline", { nodeIds: ["1:1", "1:2"] })).text).toBe('frame "Layer 1:1" #1:1 10×20\nframe "Layer 1:2" #1:2 10×20');
    expect((await call("get_outline", {})).text).toBe('frame "Selected" #7:7 5×5');
    expect(commands.map(({ command }) => command)).toEqual(["get_node_info", "get_node_info", "read_my_design"]);
  } finally {
    await close();
  }
}, 20000);

test("get_outline with nothing selected says so", async () => {
  const { call, close } = await sessionWithFigma({ read_my_design: () => [] });
  try {
    expect(await call("get_outline", {})).toEqual({ text: "Nothing is selected in Figma. Give nodeIds, or select a layer", isError: true });
  } finally {
    await close();
  }
}, 20000);
