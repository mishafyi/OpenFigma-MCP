/** A document's variables as code: CSS, a Tailwind theme, Swift, or the standard's tokens (designtokens.org), by Style Dictionary */
import StyleDictionary from "style-dictionary";
import type { DesignTokens, PlatformConfig } from "style-dictionary/types";
import { z } from "zod";

export type Format = "css" | "tailwind" | "swift" | "tokens";

const Collections = z.array(z.object({
  name: z.string(),
  modes: z.array(z.string()),
  variables: z.array(z.object({
    id: z.string(),
    name: z.string(),
    type: z.enum(["COLOR", "FLOAT", "STRING", "BOOLEAN"]),
    description: z.string(),
    scopes: z.array(z.string()),
    /** One for each mode: the value it ends at, and for an alias the variable it points at */
    values: z.array(z.object({ to: z.string().optional(), value: z.union([z.string(), z.number(), z.boolean()]).nullable() })),
  })),
}));
type Collection = z.infer<typeof Collections>[number];
type Variable = Collection["variables"][number];
type Paths = ReadonlyMap<string, readonly string[]>;

/** A color, or a size, as Style Dictionary writes it for a platform: its name there, its type and its value */
type Pair = readonly [name: string, type: string, value: string | number | boolean | { readonly value: number }];

export interface Code {
  /** One file, or one for each mode with the mode as the end of its name */
  readonly files: readonly { readonly suffix: string | null; readonly text: string }[];
  readonly collections: readonly string[];
  readonly modes: readonly string[];
  readonly variables: number;
}

/** Figma keeps numbers as 32-bit floats: 0.3 arrives as 0.30000001192092896 */
const round = (value: number): number => Math.round(value * 10_000) / 10_000;

function colorOf(hex: string): object {
  const [red, green, blue, alpha = 1] = (hex.slice(1).match(/../g) ?? []).map((part) => round(parseInt(part, 16) / 255));
  return { colorSpace: "srgb", components: [red, green, blue], alpha: Math.round(alpha * 100) / 100, hex: hex.slice(0, 7) };
}

/** A value under its type in the standard. A number is a size, unless the variable is for something without a unit */
function typed({ name, type, scopes }: Variable, value: string | number | boolean | null): { $type: string; $value: unknown } {
  if (type === "COLOR") return { $type: "color", $value: colorOf(String(value)) };
  if (type === "BOOLEAN") return { $type: "boolean", $value: value };
  if (type === "STRING") return { $type: scopes.includes("FONT_FAMILY") ? "fontFamily" : "string", $value: value };
  const number = round(Number(value));
  if (scopes.includes("OPACITY")) return { $type: "number", $value: number / 100 };
  const hasNoUnit = scopes.includes("ALL_SCOPES") ? /weight|opacity|angle|ratio|scale|count|columns|index/i.test(name) : scopes.every((scope) => scope === "FONT_WEIGHT");
  return hasNoUnit ? { $type: "number", $value: number } : { $type: "dimension", $value: { value: number, unit: "px" } };
}

/** Where each variable stands among the tokens. A name two collections share gets its collection's in front, and one that is also a group stands in it as "$root" */
function pathsOf(collections: readonly Collection[], rename: (name: string) => string): Paths {
  const names = collections.flatMap(({ variables }) => variables.map(({ name }) => rename(name)));
  const isShared = (name: string): boolean => names.indexOf(name) !== names.lastIndexOf(name);
  return new Map(collections.flatMap((collection) => collection.variables.map(({ id, name: given }) => {
    const name = rename(given);
    const isGroup = names.some((other) => other.startsWith(`${name}/`));
    return [id, [...(isShared(name) ? [collection.name] : []), ...name.split("/"), ...(isGroup ? ["$root"] : [])]] as const;
  })));
}

/** All variables in one mode, or in their collection's first where it has no such mode */
function tokensIn(mode: string | null, collections: readonly Collection[], paths: Paths): DesignTokens {
  const tokens: DesignTokens = {};
  for (const { modes, variables } of collections) {
    const place = Math.max(modes.indexOf(mode ?? ""), 0);
    for (const variable of variables) {
      const { to, value } = variable.values[place] ?? { value: null };
      const target = to === undefined ? undefined : paths.get(to);
      const path = paths.get(variable.id) ?? [];
      const token = { ...typed(variable, value), ...(target ? { $value: `{${target.join(".")}}` } : {}), ...(variable.description ? { $description: variable.description } : {}) };
      const group = path.slice(0, -1).reduce((at, part) => (at[part] ??= {}) as DesignTokens, tokens);
      group[path.at(-1) ?? ""] = token;
    }
  }
  return tokens;
}

async function formatted(tokens: DesignTokens, platform: PlatformConfig): Promise<unknown> {
  // Its log goes to stdout, where the MCP messages are
  const [file] = await new StyleDictionary({ log: { verbosity: "silent", warnings: "disabled" }, tokens, platforms: { code: platform }, hooks: { formats: {
    pairs: ({ dictionary }) => dictionary.allTokens.map(({ name, $type, $value }) => [name, $type, $value]) as unknown as string,
  } } }).formatPlatform("code");
  return file?.output;
}

const CSS = ["name/kebab", "color/css", "size/px", "fontFamily/css"];
const SWIFT = ["name/camel", "color/UIColorSwift"];
/** Words Swift keeps for itself: as names they need backticks */
const KEYWORDS = /^(as|associatedtype|break|case|catch|class|continue|default|defer|deinit|do|else|enum|extension|fallthrough|false|fileprivate|for|func|guard|if|import|in|init|inout|internal|is|let|nil|open|operator|precedencegroup|private|protocol|public|repeat|rethrows|return|self|static|struct|subscript|super|switch|throw|throws|true|try|typealias|var|where|while)$/;

/** A mode as a CSS class and as the end of a file's name */
const slugOf = (mode: string): string => mode.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
const typeName = (mode: string): string => mode.split(/[^\p{L}\p{N}]+/u).map((word) => word.slice(0, 1).toUpperCase() + word.slice(1)).join("").replace(/^\d/, "_$&");

/** The variables of the collections that have a mode besides their first one */
const idsWith = (mode: string, collections: readonly Collection[]): ReadonlySet<string> =>
  new Set(collections.filter(({ modes }) => modes.indexOf(mode) > 0).flatMap(({ variables }) => variables.map(({ id }) => id)));
const filterFor = (ids: ReadonlySet<string>, paths: Paths) => {
  const wanted = new Set([...ids].map((id) => paths.get(id)?.join("/")));
  return ({ path }: { path: string[] }): boolean => wanted.has(path.join("/"));
};

async function cssOf(collections: readonly Collection[], paths: Paths, laterModes: readonly string[]): Promise<string> {
  const block = async (mode: string | null, selector: string, filter?: (token: { path: string[] }) => boolean): Promise<string> =>
    String(await formatted(tokensIn(mode, collections, paths), { transforms: CSS, files: [{ format: "css/variables", ...(filter ? { filter } : {}), options: { selector, outputReferences: true, showFileHeader: false } }] })).trim();
  const blocks = await Promise.all([block(null, ":root"), ...laterModes.map((mode) => block(mode, `.${slugOf(mode)}`, filterFor(idsWith(mode, collections), paths)))]);
  return `${blocks.join("\n\n")}\n`;
}

async function tailwindOf(collections: readonly Collection[], paths: Paths, laterModes: readonly string[]): Promise<string> {
  const pairs = (await formatted(tokensIn(null, collections, paths), { transforms: CSS, files: [{ format: "pairs" }] })) as readonly Pair[];
  const colors = pairs.filter(([, type]) => type === "color").map(([name]) => `  --color-${name}: var(--${name});`);
  return `${await cssOf(collections, paths, laterModes)}${colors.length > 0 ? `\n@theme inline {\n${colors.join("\n")}\n}\n` : ""}`;
}

function swiftValue([, type, value]: Pair): string {
  if (type === "color") return `Color(uiColor: ${value})`;
  if (type === "dimension") return String(typeof value === "object" ? value.value : value);
  return JSON.stringify(value);
}
const SWIFT_TYPES: Readonly<Record<string, string>> = { dimension: ": CGFloat", number: ": Double" };

/** Swift lines for the tokens of `light`; a color that differs in `dark` follows the screen's appearance */
function swiftLines(light: readonly Pair[], dark: readonly Pair[]): readonly string[] {
  const inDark = new Map(dark.map((pair) => [pair[0], pair]));
  return light.map((pair) => {
    const [name, type, value] = pair;
    const other = inDark.get(name)?.[2];
    const both = type === "color" && other !== undefined && other !== value ? `Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? ${other} : ${value} })` : swiftValue(pair);
    const safe = KEYWORDS.test(name) ? `\`${name}\`` : name.replace(/^\d/, "_$&");
    return `public static let ${safe}${SWIFT_TYPES[type] ?? ""} = ${both}`;
  });
}

async function swiftOf(collections: readonly Collection[], paths: Paths, modes: readonly string[], laterModes: readonly string[]): Promise<string> {
  const pairsIn = async (mode: string | null, filter?: (token: { path: string[] }) => boolean): Promise<readonly Pair[]> =>
    (await formatted(tokensIn(mode, collections, paths), { transforms: SWIFT, files: [{ format: "pairs", ...(filter ? { filter } : {}) }] })) as readonly Pair[];
  const light = modes.find((mode) => /^light\b/i.test(mode)) ?? null;
  const dark = modes.find((mode) => /^dark\b/i.test(mode)) ?? null;
  const others = laterModes.filter((mode) => mode !== light && mode !== dark);
  const [inLight, inDark] = await Promise.all([pairsIn(light), dark === null ? [] : pairsIn(dark)]);
  const lights = new Map(inLight.map(([name, , value]) => [name, JSON.stringify(value)]));
  // Only a color switches by itself in Swift
  const onlyDark = inDark.filter(([name, type, value]) => type !== "color" && lights.get(name) !== JSON.stringify(value));
  const apart = [
    ...(dark !== null && onlyDark.length > 0 ? [[dark, onlyDark] as const] : []),
    ...(await Promise.all(others.map(async (mode) => [mode, await pairsIn(mode, filterFor(idsWith(mode, collections), paths))] as const))),
  ];
  const lines = swiftLines(inLight, inDark);
  const enums = apart.map(([mode, pairs]) => `\n    public enum ${typeName(mode)} {\n${swiftLines(pairs, []).map((line) => `        ${line}`).join("\n")}\n    }`);
  return `import SwiftUI\nimport UIKit\n\npublic enum Tokens {\n${[...lines.map((line) => `    ${line}`), ...enums].join("\n")}\n}\n`;
}

/** The variables the plugin hands over, as code */
export async function codeOf(answer: unknown, format: Format): Promise<Code> {
  const collections = Collections.parse(answer).filter(({ variables }) => variables.length > 0);
  const modes = [...new Set(collections.flatMap((collection) => (collection.modes.length > 1 ? collection.modes : [])))];
  const laterModes = [...new Set(collections.flatMap((collection) => collection.modes.slice(1)))];
  // Tailwind puts "color" in front of every color itself
  const paths = pathsOf(collections, format === "tailwind" ? (name) => name.replace(/^colou?rs?\/(?=.)/i, "") : (name) => name);
  const about = { collections: collections.map(({ name }) => name), modes, variables: collections.reduce((sum, { variables }) => sum + variables.length, 0) };
  if (format === "tokens") {
    return { ...about, files: (modes.length > 0 ? modes : [null]).map((mode) => ({ suffix: mode === null ? null : slugOf(mode), text: `${JSON.stringify(tokensIn(mode, collections, paths), null, 2)}\n` })) };
  }
  const text = format === "css" ? await cssOf(collections, paths, laterModes) : format === "tailwind" ? await tailwindOf(collections, paths, laterModes) : await swiftOf(collections, paths, modes, laterModes);
  return { ...about, files: [{ suffix: null, text }] };
}
