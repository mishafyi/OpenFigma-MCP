import { expect, test } from "bun:test";
import { reportOf, withoutScrolled } from "./check.js";
import { sessionWithFigma } from "./fake-figma.js";

const fine = { id: "1:1", name: "Map", texts: 12, problems: [] };
const broken = {
  id: "2:1", name: "Settings", texts: 14,
  problems: [
    { kind: "over", id: "2:7", text: "New", over: { id: "2:6", text: "On-trail directions" } },
    { kind: "cut", id: "2:9", text: "A title far too long", px: 60, by: { id: "2:1", name: "Settings" } },
    { kind: "taller", id: "2:10", text: "Three lines", px: 40 },
  ],
};

test("each problem names its layers, and the screens without one are only counted", () => {
  expect(reportOf([fine, broken])).toBe(`"Settings" #2:1: 3 problems
  "New" #2:7 is printed over "On-trail directions" #2:6
  "A title far too long" #2:9 is cut at the side by "Settings" #2:1, 60 px of it
  "Three lines" #2:10 runs 40 px out of its box
No text is cut or printed over another in the other 1 of 2 screens`);
  expect(reportOf([fine])).toBe("No text is cut or printed over another: 1 screen, 12 texts");
});

test("in an imported page, a line cut by far is the page's own: it scrolls sideways there", () => {
  const cut = (id: string, px: number) => ({ kind: "cut", id, text: "npx shadcn add button", px, by: { id: "3:1", name: "Command" } });
  const page = { id: "3:0", name: "Page", texts: 9, problems: [cut("3:2", 117), cut("3:3", 6), { kind: "taller", id: "3:4", text: "Title", px: 60 }] };
  expect(withoutScrolled([page])[0]?.problems.map(({ id }) => id)).toEqual(["3:3", "3:4"]);
});

test("check_design hands the screens to the plugin and says what it found", async () => {
  const { call, commands, close } = await sessionWithFigma({ check_design: () => [broken] });
  try {
    expect((await call("check_design", { nodeIds: ["2:1"] })).text).toContain('"New" #2:7 is printed over');
    expect(commands[0]).toMatchObject({ command: "check_design", params: { nodeIds: ["2:1"] } });
  } finally {
    await close();
  }
}, 20000);
