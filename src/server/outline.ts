/** A layer and what is in it, as get_node_info gives it, written one line per layer: about a tenth of the JSON's size. */
import { z } from "zod";

const Paint = z.looseObject({
  type: z.string(),
  visible: z.boolean().optional(),
  color: z.string().optional(),
  opacity: z.number().optional(),
  gradientStops: z.array(z.looseObject({ color: z.string() })).optional(),
});
type Paint = z.infer<typeof Paint>;

const Effect = z.looseObject({
  type: z.string(),
  visible: z.boolean().optional(),
  color: z.string().optional(),
  offset: z.object({ x: z.number(), y: z.number() }).optional(),
  radius: z.number().optional(),
  spread: z.number().optional(),
});

const Layout = z.looseObject({
  layoutMode: z.string().optional(),
  layoutWrap: z.string().optional(),
  itemSpacing: z.number().optional(),
  paddingTop: z.number().optional(),
  paddingRight: z.number().optional(),
  paddingBottom: z.number().optional(),
  paddingLeft: z.number().optional(),
  primaryAxisAlignItems: z.string().optional(),
  counterAxisAlignItems: z.string().optional(),
  layoutPositioning: z.string().optional(),
  layoutSizingHorizontal: z.string().optional(),
  layoutSizingVertical: z.string().optional(),
  gridColumnCount: z.number().optional(),
  gridRowCount: z.number().optional(),
});
type Layout = z.infer<typeof Layout>;

const Layer = z.looseObject({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  visible: z.boolean().optional(),
  absoluteBoundingBox: z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() }).nullish(),
  fills: z.array(Paint).optional(),
  strokes: z.array(Paint).optional(),
  strokeWeight: z.number().optional(),
  individualStrokeWeights: z.object({ top: z.number(), right: z.number(), bottom: z.number(), left: z.number() }).optional(),
  strokeAlign: z.string().optional(),
  strokeDashes: z.array(z.number()).optional(),
  cornerRadius: z.number().optional(),
  rectangleCornerRadii: z.array(z.number()).optional(),
  effects: z.array(Effect).optional(),
  opacity: z.number().optional(),
  characters: z.string().optional(),
  style: z.looseObject({
    fontFamily: z.string().nullish(), fontStyle: z.string().nullish(), fontSize: z.number().nullish(), lineHeightPx: z.number().nullish(), textAlignHorizontal: z.string().nullish(),
  }).optional(),
  textStyles: z.array(z.looseObject({ name: z.string() })).optional(),
  styles: z.record(z.string(), z.string()).optional(),
  variables: z.record(z.string(), z.unknown()).optional(),
  layout: Layout.optional(),
  inferredLayout: Layout.optional(),
  component: z.looseObject({
    name: z.string().optional(), set: z.string().optional(), link: z.string().optional(), properties: z.record(z.string(), z.unknown()).optional(),
  }).optional(),
  vectors: z.number().optional(),
  get children() {
    return z.array(Layer).optional();
  },
});
type Layer = z.infer<typeof Layer>;

/** More would fill the conversation the outline is meant to spare */
const LINES = 1500;
/** What an instance says, in short */
const SAID = 200;

const round = (value: number): number => Math.round(value * 10) / 10;
const seen = <T extends { visible?: boolean | undefined }>(item: T): boolean => item.visible !== false;

function size(length: number, sizing: string | undefined): string {
  if (sizing === "FILL") return `fill(${round(length)})`;
  return sizing === "HUG" ? `hug(${round(length)})` : String(round(length));
}

function frameOf({ layoutMode, layoutWrap, itemSpacing, primaryAxisAlignItems, counterAxisAlignItems, gridColumnCount, gridRowCount, ...rest }: Layout): string {
  const [top, right, bottom, left] = [rest.paddingTop ?? 0, rest.paddingRight ?? 0, rest.paddingBottom ?? 0, rest.paddingLeft ?? 0].map(round);
  const sides = top === bottom && right === left ? (top === right ? [top] : [top, right]) : [top, right, bottom, left];
  const ends: Record<string, string> = { CENTER: "center", MAX: "end", SPACE_BETWEEN: "between", BASELINE: "baseline" };
  return [
    layoutMode === "HORIZONTAL" ? "row" : layoutMode === "GRID" ? `grid ${gridColumnCount}×${gridRowCount}` : "column",
    itemSpacing ? `gap ${round(itemSpacing)}` : "",
    sides.some(Boolean) ? `pad ${sides.join(" ")}` : "",
    primaryAxisAlignItems ? `justify ${ends[primaryAxisAlignItems] ?? primaryAxisAlignItems.toLowerCase()}` : "",
    counterAxisAlignItems ? `align ${ends[counterAxisAlignItems] ?? counterAxisAlignItems.toLowerCase()}` : "",
    layoutWrap === "WRAP" ? "wrap" : "",
  ].filter(Boolean).join(" ");
}

function paint({ type, color, opacity, gradientStops }: Paint): string {
  if (color) return opacity === undefined || opacity === 1 ? color : `${color}/${Math.round(opacity * 100)}%`;
  if (gradientStops) return `gradient(${gradientStops.map((stop) => stop.color).join(" → ")})`;
  return type.toLowerCase();
}
const paints = (list: readonly Paint[]): string => list.filter(seen).map(paint).join(", ");

/** The name of a paint: its style's, or its variable's */
function named({ styles, variables }: Layer, field: "fill" | "stroke"): string {
  const variable = variables?.[`${field}s`];
  const [first] = Array.isArray(variable) ? variable : [variable];
  const name = styles?.[field] ?? styles?.[`${field}s`] ?? first;
  return typeof name === "string" ? ` ${name}` : "";
}

function stroke(layer: Layer): string {
  const color = paints(layer.strokes ?? []);
  if (!color) return "";
  const sides = layer.individualStrokeWeights;
  const weight = sides ? [sides.top, sides.right, sides.bottom, sides.left].map(round).join(" ") : round(layer.strokeWeight ?? 1);
  const align = layer.strokeAlign && layer.strokeAlign !== "INSIDE" ? ` ${layer.strokeAlign.toLowerCase()}` : "";
  return `stroke ${weight} ${color}${named(layer, "stroke")}${align}${layer.strokeDashes ? ` dashes ${layer.strokeDashes.join(" ")}` : ""}`;
}

function effect({ type, color, offset, radius, spread }: z.infer<typeof Effect>): string {
  if (type.endsWith("SHADOW")) {
    return `${type === "INNER_SHADOW" ? "inner-" : ""}shadow(${[offset?.x ?? 0, offset?.y ?? 0, radius ?? 0, ...(spread ? [spread] : [])].map(round).join(" ")} ${color})`;
  }
  const names: Record<string, string> = { LAYER_BLUR: "blur", BACKGROUND_BLUR: "backdrop-blur" };
  return radius === undefined ? type.toLowerCase() : `${names[type] ?? type.toLowerCase()}(${round(radius)})`;
}

/** A component's name with the properties its instance sets; Figma adds "#12:3" to a property's name */
function component({ name, set, properties }: NonNullable<Layer["component"]>): string {
  const values = Object.entries(properties ?? {}).map(([property, value]) => `${property.replace(/#[\d:]+$/, "")}: ${String(value)}`);
  return `component ${set ?? name ?? "unknown"}${values.length > 0 ? ` (${values.join(", ")})` : ""}`;
}

const textsIn = (layer: Layer): readonly string[] => (seen(layer) ? [...(layer.characters ? [layer.characters] : []), ...(layer.children ?? []).flatMap(textsIn)] : []);
function said(layer: Layer): string {
  const texts = textsIn(layer).map((text) => JSON.stringify(text)).join(", ");
  return texts.length > SAID ? `${texts.slice(0, SAID)}…` : texts;
}

function facts(layer: Layer, docs: Set<string>): readonly string[] {
  const { style, component: from } = layer;
  const isText = layer.type === "TEXT";
  const fill = paints(layer.fills ?? []);
  const radii = layer.rectangleCornerRadii;
  // The same guideline page is named once
  const link = from?.link && !docs.has(from.link) ? from.link : "";
  if (link) docs.add(link);
  return [
    from ? component(from) : "",
    link ? `docs ${link}` : "",
    isText && !isNamedByText(layer) ? JSON.stringify(layer.characters ?? "") : "",
    isText && style ? [style.fontSize ? `${style.fontSize}${style.lineHeightPx ? `/${round(style.lineHeightPx)}` : ""}` : "", style.fontFamily, style.fontStyle].filter(Boolean).join(" ") : "",
    ...new Set((layer.textStyles ?? []).map(({ name }) => name)),
    layer.layout?.layoutMode ? frameOf(layer.layout) : layer.inferredLayout?.layoutMode ? `like a ${frameOf(layer.inferredLayout)}` : "",
    fill ? `fill ${fill}${named(layer, "fill")}` : "",
    stroke(layer),
    radii && new Set(radii).size > 1 ? `r${radii.map(round).join(" ")}` : layer.cornerRadius ? `r${round(layer.cornerRadius)}` : "",
    ...(layer.effects ?? []).filter(seen).map(effect),
    layer.opacity === undefined || layer.opacity === 1 ? "" : `opacity ${Math.round(layer.opacity * 100)}%`,
    isText && style?.textAlignHorizontal && style.textAlignHorizontal !== "LEFT" ? style.textAlignHorizontal.toLowerCase() : "",
    layer.vectors ? `drawn (${layer.vectors} ${layer.vectors === 1 ? "vector" : "vectors"})` : "",
  ].filter(Boolean);
}

/** Figma names a text layer by its text, on one line, until somebody names it */
function isNamedByText({ type, name, characters }: Layer): boolean {
  return type === "TEXT" && characters !== undefined && characters.replace(/\s+/g, " ").trim() === name.replace(/\s+/g, " ").trim();
}

function head(layer: Layer, parent: Layer | undefined): string {
  const { id, type, absoluteBoundingBox: at, layout } = layer;
  const name = isNamedByText(layer) ? layer.characters : layer.name;
  const from = parent?.absoluteBoundingBox;
  const isFree = !parent?.layout?.layoutMode || layout?.layoutPositioning === "ABSOLUTE";
  // A layer inside an instance has the instance's ID in its own: long, and only an instance is asked for again
  const shown = id.startsWith("I") && type !== "INSTANCE" ? "" : ` #${id}`;
  const measures = at ? ` ${size(at.width, layout?.layoutSizingHorizontal)}×${size(at.height, layout?.layoutSizingVertical)}` : "";
  return `${type.toLowerCase().replaceAll("_", " ")} ${JSON.stringify(name)}${shown}${measures}${at && from && isFree ? ` at ${round(at.x - from.x)},${round(at.y - from.y)}` : ""}`;
}

function linesOf(layer: Layer, parent: Layer | undefined, depth: number, docs: Set<string>): readonly string[] {
  if (!seen(layer)) return [];
  // A component is used, not drawn again: its inside is shown to who asks for the instance itself
  const isClosed = layer.type === "INSTANCE" && parent !== undefined;
  const says = isClosed ? said(layer) : "";
  const line = `${"  ".repeat(depth)}${[head(layer, parent), ...facts(layer, docs), ...(says ? [`says ${says}`] : [])].join(" · ")}`;
  return isClosed ? [line] : [line, ...(layer.children ?? []).flatMap((child) => linesOf(child, layer, depth + 1, docs))];
}

/** Outlines of layers as get_node_info gives them */
export function outlineOf(layers: unknown): string {
  const docs = new Set<string>();
  const lines = z.array(Layer).parse(layers).flatMap((layer) => linesOf(layer, undefined, 0, docs));
  if (lines.length <= LINES) return lines.join("\n");
  return [...lines.slice(0, LINES), `… ${lines.length - LINES} more layers. Ask for a frame above by its #ID to read on.`].join("\n");
}
