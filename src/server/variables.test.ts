import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sessionWithFigma } from "./fake-figma.js";
import { codeOf } from "./variables.js";

const variable = (id: string, name: string, type: string, values: object[], scopes: string[] = ["ALL_SCOPES"]) => ({ id, name, type, scopes, description: "", values });
/** Two collections as the plugin hands them over: raw colors, and names for them with a light and a dark mode */
const FILE = [
  { name: "Primitives", modes: ["Value"], variables: [
    variable("1", "Blue/500", "COLOR", [{ value: "#0a84ff" }]),
    variable("2", "Blue/600", "COLOR", [{ value: "#0060df80" }]),
    variable("3", "Radius/md", "FLOAT", [{ value: 12.000000476 }]),
    variable("4", "Weight", "FLOAT", [{ value: 590 }], ["FONT_WEIGHT"]),
    variable("5", "Family", "STRING", [{ value: "SF Pro" }], ["FONT_FAMILY"]),
  ] },
  { name: "Theme", modes: ["Light", "Dark"], variables: [
    variable("6", "Labels/Primary", "COLOR", [{ to: "1", value: "#0a84ff" }, { to: "2", value: "#0060df80" }]),
    variable("7", "Labels", "COLOR", [{ value: "#000000" }, { value: "#ffffff" }]),
    // From a library, so there is no variable to point at here
    variable("8", "Accent", "COLOR", [{ to: "library", value: "#ff9500" }, { to: "library", value: "#ff9f0a" }]),
  ] },
];

test("CSS has every mode, and an alias points at its variable", async () => {
  const { files } = await codeOf(FILE, "css");
  expect(files).toEqual([{ suffix: null, text: `:root {
  --blue-500: #0a84ff;
  --blue-600: rgba(0, 96, 223, 0.5);
  --radius-md: 12px;
  --weight: 590;
  --family: 'SF Pro';
  --labels: #000000;
  --accent: #ff9500;
  --labels-primary: var(--blue-500);
}

.dark {
  --labels: #ffffff;
  --accent: #ff9f0a;
  --labels-primary: var(--blue-600);
}
` }]);
});

test("a number without a unit in Figma is a size, unless its name or use says otherwise", async () => {
  const numbers = ["Spacing/4", "Glass angle", "Aspect ratio", "Grid/Columns"].map((name, index) => variable(String(index), name, "FLOAT", [{ value: 4 }]));
  const { files: [file] } = await codeOf([{ name: "Numbers", modes: ["Value"], variables: [...numbers, variable("9", "Faded", "FLOAT", [{ value: 40 }], ["OPACITY"])] }], "css");
  expect(file?.text).toBe(":root {\n  --spacing-4: 4px;\n  --glass-angle: 4;\n  --aspect-ratio: 4;\n  --grid-columns: 4;\n  --faded: 0.4;\n}\n");
});

test("Tailwind also gets a theme with its colors", async () => {
  const { files: [file] } = await codeOf([{ name: "Colors", modes: ["Light"], variables: [variable("1", "color/primary", "COLOR", [{ value: "#0a84ff" }]), variable("2", "Space", "FLOAT", [{ value: 8 }])] }], "tailwind");
  expect(file?.text).toBe(`:root {
  --primary: #0a84ff;
  --space: 8px;
}

@theme inline {
  --color-primary: var(--primary);
}
`);
});

test("Swift colors follow light and dark by themselves", async () => {
  const { files: [file] } = await codeOf(FILE, "swift");
  expect(file?.text).toContain("public static let labels = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 1.000, green: 1.000, blue: 1.000, alpha: 1) : UIColor(red: 0.000, green: 0.000, blue: 0.000, alpha: 1) })");
  expect(file?.text).toContain("public static let blue500 = Color(uiColor: UIColor(red: 0.039, green: 0.518, blue: 1.000, alpha: 1))");
  expect(file?.text).toContain("public static let radiusMd: CGFloat = 12");
  expect(file?.text).toContain('public static let family = "SF Pro"');
});

test("Swift names are ones the compiler takes, and other modes stand in enums of their own", async () => {
  const { files: [file] } = await codeOf([{ name: "Size", modes: ["iPhone", "iPad"], variables: [variable("1", "default", "FLOAT", [{ value: 1 }, { value: 2 }]), variable("2", "100", "FLOAT", [{ value: 3 }, { value: 4 }])] }], "swift");
  expect(file?.text).toContain(`public enum Tokens {
    public static let _100: CGFloat = 3
    public static let \`default\`: CGFloat = 1

    public enum IPad {
        public static let _100: CGFloat = 4
        public static let \`default\`: CGFloat = 2
    }
}`);
});

test("what isn't a color but differs in the dark stands apart, as nothing in Swift switches it", async () => {
  const { files: [file] } = await codeOf([{ name: "Look", modes: ["Light", "Dark"], variables: [variable("1", "Shadow", "FLOAT", [{ value: 8 }, { value: 0 }]), variable("2", "Radius", "FLOAT", [{ value: 4 }, { value: 4 }])] }], "swift");
  expect(file?.text).toContain("    public enum Dark {\n        public static let shadow: CGFloat = 0\n    }");
});

test("tokens are the standard's JSON, a file for each mode", async () => {
  const { files } = await codeOf(FILE, "tokens");
  expect(files.map(({ suffix }) => suffix)).toEqual(["light", "dark"]);
  const dark = JSON.parse(files[1]?.text ?? "");
  expect(dark.Labels).toEqual({
    Primary: { $type: "color", $value: "{Blue.600}" },
    $root: { $type: "color", $value: { colorSpace: "srgb", components: [1, 1, 1], alpha: 1, hex: "#ffffff" } },
  });
  expect(dark.Radius.md).toEqual({ $type: "dimension", $value: { value: 12, unit: "px" } });
});

test("a name two collections share gets its collection in front", async () => {
  const twice = ["Brand", "Print"].map((name, index) => ({ name, modes: ["Value"], variables: [variable(String(index), "Primary", "COLOR", [{ value: "#112233" }])] }));
  expect((await codeOf(twice, "css")).files[0]?.text).toBe(":root {\n  --brand-primary: #112233;\n  --print-primary: #112233;\n}\n");
});

test("export_variables writes the file and says what is in it", async () => {
  const folder = mkdtempSync(join(tmpdir(), "openfigma-variables-"));
  const { call, commands, close } = await sessionWithFigma({ export_variables: () => FILE });
  try {
    const css = join(folder, "tokens.css");
    expect(await call("export_variables", { path: css, format: "css", collection: "e" })).toEqual({ text: `Wrote 8 variables of 2 collections (Primitives, Theme) with the modes Light and Dark to ${css}`, isError: false });
    expect(readFileSync(css, "utf8")).toStartWith(":root {");
    expect(commands[0]?.params).toMatchObject({ collection: "e" });
    expect((await call("export_variables", { path: join(folder, "t.json"), format: "tokens" })).text).toEndWith(`to ${join(folder, "t.light.json")} and ${join(folder, "t.dark.json")}`);
    expect(JSON.parse(readFileSync(join(folder, "t.light.json"), "utf8")).Accent.$value.hex).toBe("#ff9500");
  } finally {
    await close();
    rmSync(folder, { recursive: true });
  }
}, 20000);
