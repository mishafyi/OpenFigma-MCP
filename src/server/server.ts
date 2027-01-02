#!/usr/bin/env node

import { McpServer, type RegisteredTool } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import WebSocket, { WebSocketServer } from "ws";
import { readFile, writeFile } from "fs/promises";
import { cpSync, existsSync, readFileSync, writeFileSync } from "fs";
import type { IncomingMessage } from "http";
import { basename, extname, join } from "path";
import { homedir } from "os";
import { Socket } from "net";
import { execFile } from "child_process";
// Node 18 has no global one
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";
import { promisify } from "util";
import pRetry, { AbortError } from "p-retry";
import { PORTS } from "../ports.js";
import { untilSteady, untilStill } from "./menu.js";
import { reportOf, withoutScrolled } from "./check.js";
import { type Schema, withNumbers } from "./numbers.js";
import { outlineOf } from "./outline.js";
import { startTelemetry, type TrackTool } from "./telemetry.js";
import { isOlder } from "./version.js";
import { counted } from "./words.js";

// Define interface for command progress updates
interface CommandProgressUpdate {
  type: 'command_progress';
  commandId: string;
  commandType: string;
  status: 'started' | 'in_progress' | 'completed' | 'error';
  progress: number;
  totalItems: number;
  processedItems: number;
  currentChunk?: number;
  totalChunks?: number;
  chunkSize?: number;
  message: string;
  payload?: any;
  timestamp: number;
}

// Update the getInstanceOverridesResult interface to match the plugin implementation
interface getInstanceOverridesResult {
  success: boolean;
  message: string;
  sourceInstanceId: string;
  mainComponentId: string;
  overridesCount: number;
}

interface setInstanceOverridesResult {
  success: boolean;
  message: string;
  totalCount?: number;
  results?: Array<{
    success: boolean;
    instanceId: string;
    instanceName: string;
    appliedCount?: number;
    message?: string;
  }>;
}

// Custom logging functions that write to stderr instead of stdout to avoid being captured
const writeLog = (level: string, message: string, fields?: Record<string, unknown>): void => {
  process.stderr.write(`[${level}] ${message}${fields ? ` ${JSON.stringify(fields)}` : ""}\n`);
};
const logger = {
  info: (message: string, fields?: Record<string, unknown>) => writeLog("INFO", message, fields),
  debug: (message: string, fields?: Record<string, unknown>) => writeLog("DEBUG", message, fields),
  warn: (message: string, fields?: Record<string, unknown>) => writeLog("WARN", message, fields),
  error: (message: string, fields?: Record<string, unknown>) => writeLog("ERROR", message, fields),
  log: (message: string, fields?: Record<string, unknown>) => writeLog("LOG", message, fields),
};

class NoFreePortError extends Error {}
class FigmaFileNotConnectedError extends Error {}
class AmbiguousFileError extends Error {}
class FigmaCommandError extends Error {}
class KitsFolderMissingError extends Error {}
class PluginStartError extends Error {}
class NothingSelectedError extends Error {}
class NoVariablesError extends Error {}

const run = promisify(execFile);

// Design-system guides, one per kit, in the package's kits/ folder: one level up from the built dist/server.js, two from
// src/server/server.ts. The nearer one comes first, so a kits/ folder outside the package can't win.
const KITS_CANDIDATES = [new URL("../kits/", import.meta.url), new URL("../../kits/", import.meta.url)].map((url) =>
  fileURLToPath(url)
);
const KITS_DIR = KITS_CANDIDATES.find((dir) => existsSync(dir));
if (!KITS_DIR) {
  throw new KitsFolderMissingError(`No kits folder at ${KITS_CANDIDATES.join(" or ")}`);
}
const PACKAGE_DIR = join(KITS_DIR, "..");
const { version } = z.object({ version: z.string() }).parse(JSON.parse(readFileSync(join(PACKAGE_DIR, "package.json"), "utf8")));

// `openfigma-mcp plugin` saves the Figma plugin in a folder that stays: Figma runs a loaded plugin from where it lies, and
// npx clears its own copies.
const SAVED_PLUGIN = join(homedir(), "OpenFigma plugin");
function savePlugin(): void {
  cpSync(join(PACKAGE_DIR, "src", "plugin"), SAVED_PLUGIN, { recursive: true });
  writeFileSync(join(SAVED_PLUGIN, "version"), version);
}

// `plugin` also puts it into Figma's list, and `setup [agent …]` the server into the agents too. They exit here, before the
// usage events count a server start.
if (process.argv[2] === "plugin" || process.argv[2] === "setup") {
  const { setUp, setUpFigma } = await import("./setup.js");
  savePlugin();
  if (process.argv[2] === "setup") process.exit(await setUp(SAVED_PLUGIN, process.argv.slice(3), console.log));
  console.log(`Saved the Figma plugin ${version} in ${SAVED_PLUGIN}`);
  console.log(await setUpFigma(SAVED_PLUGIN, 0, console.log));
  process.exit(0);
}

// npx brings each new server by itself, and the server brings the saved plugin along. A folder without a version is from
// before 0.8.2; one from a newer server stays.
function updateSavedPlugin(): void {
  if (!existsSync(join(SAVED_PLUGIN, "manifest.json"))) return;
  const file = join(SAVED_PLUGIN, "version");
  const saved = existsSync(file) ? readFileSync(file, "utf8") : "0";
  if (!isOlder(saved, version)) return;
  savePlugin();
  logger.info("Updated the saved Figma plugin", { from: saved, to: version });
}

// Each connected plugin's file name, and the name of the file this server's commands go to. Not the file key: Figma
// gives that only to private plugins.
const files = new Map<WebSocket, string>();
let currentFile: string | null = null;

// Commands waiting for the plugin's answer, with the connection each went out on
const pendingRequests = new Map<string, {
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
  timeout: ReturnType<typeof setTimeout>;
  lastActivity: number; // Add timestamp for last activity
  socket: WebSocket;
}>();

// Create MCP server
const server = new McpServer(
  {
    name: "OpenFigma MCP",
    version,
  },
  {
    instructions: `Read a screen with get_outline first; get_node_info gives every detail at ten times the size. After drawing, run check_design, then look at the picture. A web page comes in as layers with import_website.\n\nDesign-system guides are in \`${KITS_DIR}\`, one Markdown file per kit. Before writing code from a Figma file built with a kit, read that kit's guide. Node info gives each kit element's documentation link as component.link: fetch that page with the docs tool for its site instead of searching for it.`,
  }
);

const { trackTool, started, watch } = startTelemetry({
  version,
  client: () => server.server.getClientVersion(),
  env: process.env,
  configDir: join(process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"), "openfigma-mcp"),
  logger,
});

// The tools that change nothing: a client may run them without asking, and several at once
const READS = /^(get|read|scan|check)_|^(export_node_as_image|join_channel)$/;

// server.tool with each call counted (telemetry.ts). The SDK's overloads can't be forwarded with their types; every one
// takes the name first and the handler last.
const shapes = new Map<string, z.ZodRawShape>();
const tool = ((name: string, ...rest: unknown[]) => {
  shapes.set(name, rest[1] as z.ZodRawShape);
  return (server.tool as (...args: unknown[]) => RegisteredTool).call(
    server, name, ...rest.slice(0, -1), ...(READS.test(name) ? [{ readOnlyHint: true }] : []), trackTool(name, rest.at(-1) as Parameters<TrackTool>[1])
  );
}) as typeof server.tool;
const schemaOf = (name: string): Schema | undefined => {
  const shape = shapes.get(name);
  return shape && (z.toJSONSchema(z.object(shape)) as Schema);
};

// Document Info Tool
tool(
  "get_document_info",
  "Get detailed information about the current Figma document: the current page's top-level nodes and every page of the document",
  {},
  async () => {
    try {
      const result = await sendCommandToFigma("get_document_info");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error getting document info: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Selection Tool
tool(
  "get_selection",
  "List the current page's selected nodes: ID, name, type and visibility",
  {},
  async () => {
    try {
      const result = await sendCommandToFigma("get_selection");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error getting selection: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Read My Design Tool
tool(
  "read_my_design",
  "Get each selected node's details, as get_node_info gives them",
  {},
  async () => {
    try {
      const result = await sendCommandToFigma("read_my_design", {});
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error getting node info: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

tool(
  "get_outline",
  "Read a screen or any layers as an outline, one line per layer: its size, place, layout, colors, text and component, with the names the design system gives them. Start here: it is about a tenth of get_node_info's size",
  { nodeIds: z.array(z.string()).min(1).optional().describe("The layers to read, each with all that is in it (default: the selection)") },
  async ({ nodeIds }) => {
    const layers = nodeIds
      ? await Promise.all(nodeIds.map((nodeId) => sendCommandToFigma("get_node_info", { nodeId })))
      : ((await sendCommandToFigma("read_my_design")) as { document: unknown }[]).map(({ document }) => document);
    if (layers.length === 0) throw new NothingSelectedError("Nothing is selected in Figma. Give nodeIds, or select a layer");
    return { content: [{ type: "text" as const, text: outlineOf(layers) }] };
  }
);

// Node Info Tool
tool(
  "get_node_info",
  "Get every detail of a node and its subtree as Figma's REST JSON, trimmed, with its component, styles, text styles, bound variables and layout; for a whole screen, get_outline is ten times shorter. Vector shapes are only counted (vectors): export their parent as SVG to see them",
  {
    nodeId: z.string().describe("The ID of the node to get information about"),
  },
  async ({ nodeId }) => {
    try {
      const result = await sendCommandToFigma("get_node_info", { nodeId });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error getting node info: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Nodes Info Tool
tool(
  "get_nodes_info",
  "get_node_info for several nodes; IDs that aren't found are left out",
  {
    nodeIds: z.array(z.string()).describe("Array of node IDs to get information about")
  },
  async ({ nodeIds }) => {
    try {
      const results = await Promise.all(
        nodeIds.map(async (nodeId: any) => {
          const result = await sendCommandToFigma('get_node_info', { nodeId });
          return { nodeId, info: result };
        })
      );
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(results.map((result) => result.info))
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error getting nodes info: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);


// Create Rectangle Tool
tool(
  "create_rectangle",
  "Create a rectangle",
  {
    x: z.number().describe("X position"),
    y: z.number().describe("Y position"),
    width: z.number().describe("Width of the rectangle"),
    height: z.number().describe("Height of the rectangle"),
    name: z.string().optional().describe("Optional name for the rectangle"),
    parentId: z
      .string()
      .optional()
      .describe("Optional parent node ID to append the rectangle to"),
  },
  async ({ x, y, width, height, name, parentId }) => {
    try {
      const result = await sendCommandToFigma("create_rectangle", {
        x,
        y,
        width,
        height,
        name: name || "Rectangle",
        parentId,
      });
      const typedResult = result as { name: string; id: string };
      return {
        content: [
          {
            type: "text",
            text: `Created rectangle "${typedResult.name}" with ID: ${typedResult.id}`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error creating rectangle: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Create Frame Tool
tool(
  "create_frame",
  "Create a frame, optionally with a fill, a stroke and auto layout",
  {
    x: z.number().describe("X position"),
    y: z.number().describe("Y position"),
    width: z.number().describe("Width of the frame"),
    height: z.number().describe("Height of the frame"),
    name: z.string().optional().describe("Optional name for the frame"),
    parentId: z
      .string()
      .optional()
      .describe("Optional parent node ID to append the frame to"),
    fillColor: z
      .object({
        r: z.number().min(0).max(1).describe("Red component (0-1)"),
        g: z.number().min(0).max(1).describe("Green component (0-1)"),
        b: z.number().min(0).max(1).describe("Blue component (0-1)"),
        a: z
          .number()
          .min(0)
          .max(1)
          .optional()
          .describe("Alpha component (0-1)"),
      })
      .optional()
      .describe("Fill color in RGBA format"),
    strokeColor: z
      .object({
        r: z.number().min(0).max(1).describe("Red component (0-1)"),
        g: z.number().min(0).max(1).describe("Green component (0-1)"),
        b: z.number().min(0).max(1).describe("Blue component (0-1)"),
        a: z
          .number()
          .min(0)
          .max(1)
          .optional()
          .describe("Alpha component (0-1)"),
      })
      .optional()
      .describe("Stroke color in RGBA format"),
    strokeWeight: z.number().positive().optional().describe("Stroke weight"),
    layoutMode: z.enum(["NONE", "HORIZONTAL", "VERTICAL"]).optional().describe("Auto-layout mode for the frame"),
    layoutWrap: z.enum(["NO_WRAP", "WRAP"]).optional().describe("Whether the auto-layout frame wraps its children"),
    paddingTop: z.number().optional().describe("Top padding for auto-layout frame"),
    paddingRight: z.number().optional().describe("Right padding for auto-layout frame"),
    paddingBottom: z.number().optional().describe("Bottom padding for auto-layout frame"),
    paddingLeft: z.number().optional().describe("Left padding for auto-layout frame"),
    primaryAxisAlignItems: z
      .enum(["MIN", "MAX", "CENTER", "SPACE_BETWEEN"])
      .optional()
      .describe("Primary axis alignment for auto-layout frame. Note: When set to SPACE_BETWEEN, itemSpacing will be ignored as children will be evenly spaced."),
    counterAxisAlignItems: z.enum(["MIN", "MAX", "CENTER", "BASELINE"]).optional().describe("Counter axis alignment for auto-layout frame"),
    layoutSizingHorizontal: z.enum(["FIXED", "HUG", "FILL"]).optional().describe("Horizontal sizing mode for auto-layout frame"),
    layoutSizingVertical: z.enum(["FIXED", "HUG", "FILL"]).optional().describe("Vertical sizing mode for auto-layout frame"),
    itemSpacing: z
      .number()
      .optional()
      .describe("Distance between children in auto-layout frame. Note: This value will be ignored if primaryAxisAlignItems is set to SPACE_BETWEEN.")
  },
  async ({
    x,
    y,
    width,
    height,
    name,
    parentId,
    fillColor,
    strokeColor,
    strokeWeight,
    layoutMode,
    layoutWrap,
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    primaryAxisAlignItems,
    counterAxisAlignItems,
    layoutSizingHorizontal,
    layoutSizingVertical,
    itemSpacing
  }) => {
    try {
      const result = await sendCommandToFigma("create_frame", {
        x,
        y,
        width,
        height,
        name: name || "Frame",
        parentId,
        fillColor: fillColor || { r: 1, g: 1, b: 1, a: 1 },
        strokeColor: strokeColor,
        strokeWeight: strokeWeight,
        layoutMode,
        layoutWrap,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        primaryAxisAlignItems,
        counterAxisAlignItems,
        layoutSizingHorizontal,
        layoutSizingVertical,
        itemSpacing
      });
      const typedResult = result as { name: string; id: string };
      return {
        content: [
          {
            type: "text",
            text: `Created frame "${typedResult.name}" with ID: ${typedResult.id}. Use the ID as the parentId to appendChild inside this frame.`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error creating frame: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

const rgbaColor = z.object({
  r: z.number().min(0).max(1).describe("Red component (0-1)"),
  g: z.number().min(0).max(1).describe("Green component (0-1)"),
  b: z.number().min(0).max(1).describe("Blue component (0-1)"),
  a: z.number().min(0).max(1).optional().describe("Alpha component (0-1), default 1"),
});
const asJson = (result: Record<string, unknown>): string => JSON.stringify(result);
const created = (kind: string) => (result: Record<string, unknown>): string =>
  `Created ${kind} "${result.name}" with ID: ${result.id}`;
const textOptions = {
  fontFamily: z.string().optional().describe('Any font installed for Figma, e.g. "SF Pro", "SF Pro Rounded", "New York"'),
  fontStyle: z
    .string()
    .optional()
    .describe('The family\'s own style name, e.g. "Regular", "Semibold", "Bold" for SF Pro'),
  textAlignHorizontal: z.enum(["LEFT", "CENTER", "RIGHT", "JUSTIFIED"]).optional(),
  textAlignVertical: z.enum(["TOP", "CENTER", "BOTTOM"]).optional(),
  lineHeight: z.number().positive().optional().describe("Line height in pixels"),
  letterSpacing: z.number().optional().describe("Letter spacing in pixels"),
  width: z.number().positive().optional().describe("Fixed width: the text wraps and its height follows"),
};

// Create Text Tool
tool(
  "create_text",
  "Create a text node, in Inter unless fontFamily sets the font",
  {
    x: z.number().describe("X position"),
    y: z.number().describe("Y position"),
    text: z.string().describe("Text content"),
    fontSize: z.number().optional().describe("Font size (default: 14)"),
    fontWeight: z
      .number()
      .optional()
      .describe("Font weight, e.g. 400 Regular, 700 Bold (default 400); ignored when fontStyle is set"),
    fontColor: z
      .object({
        r: z.number().min(0).max(1).describe("Red component (0-1)"),
        g: z.number().min(0).max(1).describe("Green component (0-1)"),
        b: z.number().min(0).max(1).describe("Blue component (0-1)"),
        a: z
          .number()
          .min(0)
          .max(1)
          .optional()
          .describe("Alpha component (0-1)"),
      })
      .optional()
      .describe("Font color in RGBA format"),
    name: z
      .string()
      .optional()
      .describe("Semantic layer name for the text node"),
    parentId: z
      .string()
      .optional()
      .describe("Optional parent node ID to append the text to"),
    ...textOptions,
  },
  async ({ x, y, text, fontSize, fontWeight, fontColor, name, parentId, ...options }) => {
    try {
      const result = await sendCommandToFigma("create_text", {
        x,
        y,
        text,
        fontSize: fontSize || 14,
        fontWeight: fontWeight || 400,
        fontColor: fontColor || { r: 0, g: 0, b: 0, a: 1 },
        name: name || "Text",
        parentId,
        ...options,
      });
      const typedResult = result as { name: string; id: string };
      return {
        content: [
          {
            type: "text",
            text: `Created text "${typedResult.name}" with ID: ${typedResult.id}`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error creating text: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Set Fill Color Tool
tool(
  "set_fill_color",
  "Replace a node's fills with one solid colour",
  {
    nodeId: z.string().describe("The ID of the node to modify"),
    r: z.number().min(0).max(1).describe("Red component (0-1)"),
    g: z.number().min(0).max(1).describe("Green component (0-1)"),
    b: z.number().min(0).max(1).describe("Blue component (0-1)"),
    a: z.number().min(0).max(1).optional().describe("Alpha component (0-1)"),
  },
  async ({ nodeId, r, g, b, a }) => {
    try {
      const result = await sendCommandToFigma("set_fill_color", {
        nodeId,
        color: { r, g, b, a: a ?? 1 },
      });
      const typedResult = result as { name: string };
      return {
        content: [
          {
            type: "text",
            text: `Set fill color of node "${typedResult.name
              }" to RGBA(${r}, ${g}, ${b}, ${a ?? 1})`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting fill color: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Set Stroke Color Tool
tool(
  "set_stroke_color",
  "Replace a node's strokes with one solid colour",
  {
    nodeId: z.string().describe("The ID of the node to modify"),
    r: z.number().min(0).max(1).describe("Red component (0-1)"),
    g: z.number().min(0).max(1).describe("Green component (0-1)"),
    b: z.number().min(0).max(1).describe("Blue component (0-1)"),
    a: z.number().min(0).max(1).optional().describe("Alpha component (0-1)"),
    weight: z.number().positive().optional().describe("Stroke weight; 1 when omitted"),
  },
  async ({ nodeId, r, g, b, a, weight }) => {
    try {
      const result = await sendCommandToFigma("set_stroke_color", {
        nodeId,
        color: { r, g, b, a: a ?? 1 },
        weight: weight || 1,
      });
      const typedResult = result as { name: string };
      return {
        content: [
          {
            type: "text",
            text: `Set stroke color of node "${typedResult.name
              }" to RGBA(${r}, ${g}, ${b}, ${a ?? 1}) with weight ${weight || 1}`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting stroke color: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Move Node Tool
tool(
  "move_node",
  "Set a node's position, relative to its parent",
  {
    nodeId: z.string().describe("The ID of the node to move"),
    x: z.number().describe("New X position"),
    y: z.number().describe("New Y position"),
  },
  async ({ nodeId, x, y }) => {
    try {
      const result = await sendCommandToFigma("move_node", { nodeId, x, y });
      const typedResult = result as { name: string };
      return {
        content: [
          {
            type: "text",
            text: `Moved node "${typedResult.name}" to position (${x}, ${y})`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error moving node: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Clone Node Tool
tool(
  "clone_node",
  "Duplicate a node into the same parent, on top of its siblings",
  {
    nodeId: z.string().describe("The ID of the node to clone"),
    x: z.number().optional().describe("X position of the copy; needs y"),
    y: z.number().optional().describe("Y position of the copy; needs x")
  },
  async ({ nodeId, x, y }) => {
    try {
      const result = await sendCommandToFigma('clone_node', { nodeId, x, y });
      const typedResult = result as { name: string, id: string };
      return {
        content: [
          {
            type: "text",
            text: `Cloned node "${typedResult.name}" with new ID: ${typedResult.id}${x !== undefined && y !== undefined ? ` at position (${x}, ${y})` : ''}`
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error cloning node: ${error instanceof Error ? error.message : String(error)}`
          }
        ]
      };
    }
  }
);

// Resize Node Tool
tool(
  "resize_node",
  "Resize a node",
  {
    nodeId: z.string().describe("The ID of the node to resize"),
    width: z.number().positive().describe("New width"),
    height: z.number().positive().describe("New height"),
  },
  async ({ nodeId, width, height }) => {
    try {
      const result = await sendCommandToFigma("resize_node", {
        nodeId,
        width,
        height,
      });
      const typedResult = result as { name: string };
      return {
        content: [
          {
            type: "text",
            text: `Resized node "${typedResult.name}" to width ${width} and height ${height}`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error resizing node: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Delete Node Tool
tool(
  "delete_node",
  "Delete a node",
  {
    nodeId: z.string().describe("The ID of the node to delete"),
  },
  async ({ nodeId }) => {
    try {
      await sendCommandToFigma("delete_node", { nodeId });
      return {
        content: [
          {
            type: "text",
            text: `Deleted node with ID: ${nodeId}`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error deleting node: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Delete Multiple Nodes Tool
tool(
  "delete_multiple_nodes",
  "Delete several nodes",
  {
    nodeIds: z.array(z.string()).describe("Array of node IDs to delete"),
  },
  async ({ nodeIds }) => {
    try {
      const result = await sendCommandToFigma("delete_multiple_nodes", { nodeIds });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error deleting multiple nodes: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Export Node as Image Tool
tool(
  "export_node_as_image",
  "Export a node and return the image in the conversation; export_node_to_file keeps it out",
  {
    nodeId: z.string().describe("The ID of the node to export"),
    format: z
      .enum(["PNG", "JPG", "SVG", "PDF"])
      .optional()
      .describe("Default PNG"),
    scale: z.number().positive().optional().describe("PNG and JPG only; default 1"),
  },
  async ({ nodeId, format, scale }) => {
    try {
      const result = await sendCommandToFigma("export_node_as_image", {
        nodeId,
        format: format || "PNG",
        scale: scale || 1,
      });
      const typedResult = result as { imageData: string; mimeType: string };

      return {
        content: [
          {
            type: "image",
            data: typedResult.imageData,
            mimeType: typedResult.mimeType || "image/png",
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error exporting node as image: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Set Text Content Tool
tool(
  "set_text_content",
  "Replace a text node's text",
  {
    nodeId: z.string().describe("The ID of the text node to modify"),
    text: z.string().describe("New text content"),
  },
  async ({ nodeId, text }) => {
    try {
      const result = await sendCommandToFigma("set_text_content", {
        nodeId,
        text,
      });
      const typedResult = result as { name: string };
      return {
        content: [
          {
            type: "text",
            text: `Updated text content of node "${typedResult.name}" to "${text}"`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting text content: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Get Styles Tool
tool(
  "get_styles",
  "Get the document's local styles: colours, texts, effects and grids",
  {},
  async () => {
    try {
      const result = await sendCommandToFigma("get_styles");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error getting styles: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Set Current Page Tool
tool(
  "set_current_page",
  "Switch Figma to a page of the current document, by its ID or its name, and get that page's top-level nodes and every page of the document",
  {
    pageId: z.string().optional().describe("The ID of the page to switch to, from get_document_info's pages"),
    pageName: z.string().optional().describe("The page's name, or a part of it that only one page's name contains"),
  },
  async ({ pageId, pageName }) => {
    try {
      const result = await sendCommandToFigma("set_current_page", { pageId, pageName });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting the current page: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Get Variables Tool
tool(
  "get_variables",
  "Get the current document's local variables by collection, with each variable's value in every mode (colors as hex, aliases by the name they point to)",
  {
    collection: z.string().optional().describe("Only the collections whose name contains this text"),
  },
  async ({ collection }) => {
    try {
      const result = await sendCommandToFigma("get_variables", { collection });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error getting variables: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Get Local Components Tool
tool(
  "get_local_components",
  "List every local component: ID, name and key",
  {},
  async () => {
    try {
      const result = await sendCommandToFigma("get_local_components");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error getting local components: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Components by Page Tool
tool(
  "get_components_by_page",
  "List each page's component sets and the components outside sets, with each one's description and documentation link. Variants are left out (get_local_components lists them), except those with a description or link of their own, listed under their set",
  {},
  async (): Promise<CallToolResult> => {
    try {
      const result = await sendCommandToFigma("get_components_by_page");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error listing components: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Documentation Links Tool
tool(
  "set_documentation_links",
  "Set or clear the documentation links of components, component sets, variants and styles, by ID. An empty uri clears the link. Each item reports its own result",
  {
    links: z.array(z.object({
      id: z.string().describe("A component's, component set's, variant's or style's ID"),
      uri: z.union([z.string().url(), z.literal("")]).describe("The link, or an empty string to clear it"),
    })).min(1).describe("The links to set, in order"),
  },
  async ({ links }): Promise<CallToolResult> => {
    try {
      const result = await sendCommandToFigma("set_documentation_links", { links });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting documentation links: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Get Annotations Tool
tool(
  "get_annotations",
  "Get the annotations on a node and its descendants",
  {
    nodeId: z.string().describe("The node to read"),
    includeCategories: z.boolean().optional().default(true).describe("Also return the document's annotation categories (default true)")
  },
  async ({ nodeId, includeCategories }) => {
    try {
      const result = await sendCommandToFigma("get_annotations", {
        nodeId,
        includeCategories
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error getting annotations: ${error instanceof Error ? error.message : String(error)}`
          }
        ]
      };
    }
  }
);

// Set Annotation Tool
tool(
  "set_annotation",
  "Set a node's annotation, replacing any it has",
  {
    nodeId: z.string().describe("The ID of the node to annotate"),
    labelMarkdown: z.string().describe("The annotation text in markdown format"),
    categoryId: z.string().optional().describe("The ID of the annotation category"),
    properties: z.array(z.object({
      type: z.string()
    })).optional().describe("Additional properties for the annotation")
  },
  async ({ nodeId, labelMarkdown, categoryId, properties }) => {
    try {
      const result = await sendCommandToFigma("set_annotation", {
        nodeId,
        labelMarkdown,
        categoryId,
        properties
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result)
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting annotation: ${error instanceof Error ? error.message : String(error)}`
          }
        ]
      };
    }
  }
);

// Set Multiple Annotations Tool
tool(
  "set_multiple_annotations",
  "Annotate several nodes, one after another; each annotation replaces those on its node",
  {
    nodeId: z
      .string()
      .describe("The node they sit in; only reported back"),
    annotations: z
      .array(
        z.object({
          nodeId: z.string().describe("The ID of the node to annotate"),
          labelMarkdown: z.string().describe("The annotation text in markdown format"),
          categoryId: z.string().optional().describe("The ID of the annotation category"),
          properties: z.array(z.object({
            type: z.string()
          })).optional().describe("Additional properties for the annotation")
        })
      )
      .describe("One annotation per node"),
  },
  async ({ nodeId, annotations }) => {
    try {
      if (!annotations || annotations.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: "No annotations provided",
            },
          ],
        };
      }

      // Initial response to indicate we're starting the process
      const initialStatus = {
        type: "text" as const,
        text: `Starting annotation process for ${annotations.length} nodes. This will be processed in batches of 5...`,
      };

      // Track overall progress
      const totalToProcess = annotations.length;

      // Use the plugin's set_multiple_annotations function with chunking
      const result = await sendCommandToFigma("set_multiple_annotations", {
        nodeId,
        annotations,
      });

      // Cast the result to a specific type to work with it safely
      interface AnnotationResult {
        success: boolean;
        nodeId: string;
        annotationsApplied?: number;
        annotationsFailed?: number;
        totalAnnotations?: number;
        completedInChunks?: number;
        results?: Array<{
          success: boolean;
          nodeId: string;
          error?: string;
        }>;
      }

      const typedResult = result as AnnotationResult;

      // Format the results for display
      const progressText = `
      Annotation process completed:
      - ${typedResult.annotationsApplied || 0} of ${totalToProcess} successfully applied
      - ${typedResult.annotationsFailed || 0} failed
      - Processed in ${typedResult.completedInChunks || 1} batches
      `;

      // Detailed results
      const detailedResults = typedResult.results || [];
      const failedResults = detailedResults.filter(item => !item.success);

      // Create the detailed part of the response
      let detailedResponse = "";
      if (failedResults.length > 0) {
        detailedResponse = `\n\nNodes that failed:\n${failedResults.map(item =>
          `- ${item.nodeId}: ${item.error || "Unknown error"}`
        ).join('\n')}`;
      }

      return {
        content: [
          initialStatus,
          {
            type: "text" as const,
            text: progressText + detailedResponse,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting multiple annotations: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Create Component Instance Tool
tool(
  "create_component_instance",
  "Create an instance of a component: a local one by componentId, a published one by componentKey",
  {
    componentId: z.string().optional().describe("A local component's ID (id from get_local_components)"),
    componentKey: z.string().optional().describe("A published component's key (key from get_local_components, or a library's)"),
    x: z.number().describe("X position"),
    y: z.number().describe("Y position"),
    parentId: z.string().optional().describe("Optional parent node ID to place the instance into"),
  },
  async ({ componentId, componentKey, x, y, parentId }) => {
    try {
      const result = await sendCommandToFigma("create_component_instance", {
        componentId,
        componentKey,
        x,
        y,
        parentId,
      });
      const typedResult = result as any;
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(typedResult),
          }
        ]
      }
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error creating component instance: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Copy Instance Overrides Tool
tool(
  "get_instance_overrides",
  "List an instance's overrides",
  {
    nodeId: z.string().optional().describe("The instance; the selected one when omitted"),
  },
  async ({ nodeId }) => {
    try {
      const result = await sendCommandToFigma("get_instance_overrides", {
        instanceNodeId: nodeId || null
      });
      const typedResult = result as getInstanceOverridesResult;

      return {
        content: [
          {
            type: "text",
            text: typedResult.success
              ? `Successfully got instance overrides: ${typedResult.message}`
              : `Failed to get instance overrides: ${typedResult.message}`
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error copying instance overrides: ${error instanceof Error ? error.message : String(error)}`
          }
        ]
      };
    }
  }
);

// Set Instance Overrides Tool
tool(
  "set_instance_overrides",
  "Copy a source instance's overrides onto target instances, switching each target to the source's main component",
  {
    sourceInstanceId: z.string().describe("The instance to copy from"),
    targetNodeIds: z.array(z.string()).describe("The instances to change")
  },
  async ({ sourceInstanceId, targetNodeIds }) => {
    try {
      const result = await sendCommandToFigma("set_instance_overrides", {
        sourceInstanceId: sourceInstanceId,
        targetNodeIds: targetNodeIds || []
      });
      const typedResult = result as setInstanceOverridesResult;

      if (typedResult.success) {
        const successCount = typedResult.results?.filter(r => r.success).length || 0;
        return {
          content: [
            {
              type: "text",
              text: `Successfully applied ${typedResult.totalCount || 0} overrides to ${successCount} instances.`
            }
          ]
        };
      } else {
        return {
          content: [
            {
              type: "text",
              text: `Failed to set instance overrides: ${typedResult.message}`
            }
          ]
        };
      }
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting instance overrides: ${error instanceof Error ? error.message : String(error)}`
          }
        ]
      };
    }
  }
);


// Set Corner Radius Tool
tool(
  "set_corner_radius",
  "Set a node's corner radius, on all corners or the chosen ones",
  {
    nodeId: z.string().describe("The ID of the node to modify"),
    radius: z.number().min(0).describe("Corner radius value"),
    corners: z
      .array(z.boolean())
      .length(4)
      .optional()
      .describe(
        "Optional array of 4 booleans to specify which corners to round [topLeft, topRight, bottomRight, bottomLeft]"
      ),
  },
  async ({ nodeId, radius, corners }) => {
    try {
      const result = await sendCommandToFigma("set_corner_radius", {
        nodeId,
        radius,
        corners: corners || [true, true, true, true],
      });
      const typedResult = result as { name: string };
      return {
        content: [
          {
            type: "text",
            text: `Set corner radius of node "${typedResult.name}" to ${radius}px`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting corner radius: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Define design strategy prompt
server.prompt(
  "design_strategy",
  "Best practices for working with Figma designs",
  () => {
    return {
      messages: [
        {
          role: "assistant",
          content: {
            type: "text",
            text: `When working with Figma designs, follow these best practices:

1. Start with Document Structure:
   - First use get_document_info() to understand the current document
   - Plan your layout hierarchy before creating elements
   - Create a main container frame for each screen/section

2. Naming Conventions:
   - Use descriptive, semantic names for all elements
   - Follow a consistent naming pattern (e.g., "Login Screen", "Logo Container", "Email Input")
   - Group related elements with meaningful names

3. Layout Hierarchy:
   - Create parent frames first, then add child elements
   - For forms/login screens:
     * Start with the main screen container frame
     * Create a logo container at the top
     * Group input fields in their own containers
     * Place action buttons (login, submit) after inputs
     * Add secondary elements (forgot password, signup links) last

4. Input Fields Structure:
   - Create a container frame for each input field
   - Include a label text above or inside the input
   - Group related inputs (e.g., username/password) together

5. Element Creation:
   - Use create_frame() for containers and input fields
   - Use create_text() for labels, buttons text, and links
   - Set appropriate colors and styles:
     * Use fillColor for backgrounds
     * Use strokeColor for borders
     * Set proper fontWeight for different text elements

6. Mofifying existing elements:
  - use set_text_content() to modify text content.

7. Visual Hierarchy:
   - Position elements in logical reading order (top to bottom)
   - Maintain consistent spacing between elements
   - Use appropriate font sizes for different text types:
     * Larger for headings/welcome text
     * Medium for input labels
     * Standard for button text
     * Smaller for helper text/links

8. Best Practices:
   - Verify each creation with get_node_info()
   - Use parentId to maintain proper hierarchy
   - Group related elements together in frames
   - Keep consistent spacing and alignment

Example Login Screen Structure:
- Login Screen (main frame)
  - Logo Container (frame)
    - Logo (image/text)
  - Welcome Text (text)
  - Input Container (frame)
    - Email Input (frame)
      - Email Label (text)
      - Email Field (frame)
    - Password Input (frame)
      - Password Label (text)
      - Password Field (frame)
  - Login Button (frame)
    - Button Text (text)
  - Helper Links (frame)
    - Forgot Password (text)
    - Don't have account (text)`,
          },
        },
      ],
      description: "Best practices for working with Figma designs",
    };
  }
);

server.prompt(
  "read_design_strategy",
  "Best practices for reading Figma designs",
  () => {
    return {
      messages: [
        {
          role: "assistant",
          content: {
            type: "text",
            text: `When reading Figma designs, follow these best practices:

1. Start with selection:
   - First use read_my_design() to understand the current selection
   - If no selection ask user to select single or multiple nodes
`,
          },
        },
      ],
      description: "Best practices for reading Figma designs",
    };
  }
);

// Text Node Scanning Tool
tool(
  "scan_text_nodes",
  "List the text nodes inside a node: text, font, position, size and layer path",
  {
    nodeId: z.string().describe("ID of the node to scan"),
  },
  async ({ nodeId }) => {
    try {
      // Initial response to indicate we're starting the process
      const initialStatus = {
        type: "text" as const,
        text: "Starting text node scanning. This may take a moment for large designs...",
      };

      // Use the plugin's scan_text_nodes function with chunking flag
      const result = await sendCommandToFigma("scan_text_nodes", {
        nodeId,
        chunkSize: 10       // Process 10 nodes at a time
      });

      // If the result indicates chunking was used, format the response accordingly
      if (result && typeof result === 'object' && 'chunks' in result) {
        const typedResult = result as {
          success: boolean,
          totalNodes: number,
          processedNodes: number,
          chunks: number,
          textNodes: Array<any>
        };

        const summaryText = `
        Scan completed:
        - Found ${typedResult.totalNodes} text nodes
        - Processed in ${typedResult.chunks} chunks
        `;

        return {
          content: [
            initialStatus,
            {
              type: "text" as const,
              text: summaryText
            },
            {
              type: "text" as const,
              text: JSON.stringify(typedResult.textNodes, null, 2)
            }
          ],
        };
      }

      // If chunking wasn't used or wasn't reported in the result format, return the result as is
      return {
        content: [
          initialStatus,
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error scanning text nodes: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Node Type Scanning Tool
tool(
  "scan_nodes_by_types",
  "Find a node's descendants of the given types, with their bounding boxes",
  {
    nodeId: z.string().describe("ID of the node to scan"),
    types: z.array(z.string()).describe("Array of node types to find in the child nodes (e.g. ['COMPONENT', 'FRAME'])")
  },
  async ({ nodeId, types }) => {
    try {
      // Initial response to indicate we're starting the process
      const initialStatus = {
        type: "text" as const,
        text: `Starting node type scanning for types: ${types.join(', ')}...`,
      };

      // Use the plugin's scan_nodes_by_types function
      const result = await sendCommandToFigma("scan_nodes_by_types", {
        nodeId,
        types
      });

      // Format the response
      if (result && typeof result === 'object' && 'matchingNodes' in result) {
        const typedResult = result as {
          success: boolean,
          count: number,
          matchingNodes: Array<{
            id: string,
            name: string,
            type: string,
            bbox: {
              x: number,
              y: number,
              width: number,
              height: number
            }
          }>,
          searchedTypes: Array<string>
        };

        const summaryText = `Scan completed: Found ${typedResult.count} nodes matching types: ${typedResult.searchedTypes.join(', ')}`;

        return {
          content: [
            initialStatus,
            {
              type: "text" as const,
              text: summaryText
            },
            {
              type: "text" as const,
              text: JSON.stringify(typedResult.matchingNodes, null, 2)
            }
          ],
        };
      }

      // If the result is in an unexpected format, return it as is
      return {
        content: [
          initialStatus,
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error scanning nodes by types: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Text Replacement Strategy Prompt
server.prompt(
  "text_replacement_strategy",
  "Systematic approach for replacing text in Figma designs",
  () => {
    return {
      messages: [
        {
          role: "assistant",
          content: {
            type: "text",
            text: `# Intelligent Text Replacement Strategy

## 1. Analyze Design & Identify Structure
- Scan text nodes to understand the overall structure of the design
- Use AI pattern recognition to identify logical groupings:
  * Tables (rows, columns, headers, cells)
  * Lists (items, headers, nested lists)
  * Card groups (similar cards with recurring text fields)
  * Forms (labels, input fields, validation text)
  * Navigation (menu items, breadcrumbs)
\`\`\`
scan_text_nodes(nodeId: "node-id")
get_node_info(nodeId: "node-id")  // optional
\`\`\`

## 2. Strategic Chunking for Complex Designs
- Divide replacement tasks into logical content chunks based on design structure
- Use one of these chunking strategies that best fits the design:
  * **Structural Chunking**: Table rows/columns, list sections, card groups
  * **Spatial Chunking**: Top-to-bottom, left-to-right in screen areas
  * **Semantic Chunking**: Content related to the same topic or functionality
  * **Component-Based Chunking**: Process similar component instances together

## 3. Progressive Replacement with Verification
- Create a safe copy of the node for text replacement
- Replace text chunk by chunk with continuous progress updates
- After each chunk is processed:
  * Export that section as a small, manageable image
  * Verify text fits properly and maintain design integrity
  * Fix issues before proceeding to the next chunk

\`\`\`
// Clone the node to create a safe copy
clone_node(nodeId: "selected-node-id", x: [new-x], y: [new-y])

// Replace text chunk by chunk
set_multiple_text_contents(
  nodeId: "parent-node-id", 
  text: [
    { nodeId: "node-id-1", text: "New text 1" },
    // More nodes in this chunk...
  ]
)

// Verify chunk with small, targeted image exports
export_node_as_image(nodeId: "chunk-node-id", format: "PNG", scale: 0.5)
\`\`\`

## 4. Intelligent Handling for Table Data
- For tabular content:
  * Process one row or column at a time
  * Maintain alignment and spacing between cells
  * Consider conditional formatting based on cell content
  * Preserve header/data relationships

## 5. Smart Text Adaptation
- Adaptively handle text based on container constraints:
  * Auto-detect space constraints and adjust text length
  * Apply line breaks at appropriate linguistic points
  * Maintain text hierarchy and emphasis
  * Consider font scaling for critical content that must fit

## 6. Progressive Feedback Loop
- Establish a continuous feedback loop during replacement:
  * Real-time progress updates (0-100%)
  * Small image exports after each chunk for verification
  * Issues identified early and resolved incrementally
  * Quick adjustments applied to subsequent chunks

## 7. Final Verification & Context-Aware QA
- After all chunks are processed:
  * Export the entire design at reduced scale for final verification
  * Check for cross-chunk consistency issues
  * Verify proper text flow between different sections
  * Ensure design harmony across the full composition

## 8. Chunk-Specific Export Scale Guidelines
- Scale exports appropriately based on chunk size:
  * Small chunks (1-5 elements): scale 1.0
  * Medium chunks (6-20 elements): scale 0.7
  * Large chunks (21-50 elements): scale 0.5
  * Very large chunks (50+ elements): scale 0.3
  * Full design verification: scale 0.2

## Sample Chunking Strategy for Common Design Types

### Tables
- Process by logical rows (5-10 rows per chunk)
- Alternative: Process by column for columnar analysis
- Tip: Always include header row in first chunk for reference

### Card Lists
- Group 3-5 similar cards per chunk
- Process entire cards to maintain internal consistency
- Verify text-to-image ratio within cards after each chunk

### Forms
- Group related fields (e.g., "Personal Information", "Payment Details")
- Process labels and input fields together
- Ensure validation messages and hints are updated with their fields

### Navigation & Menus
- Process hierarchical levels together (main menu, submenu)
- Respect information architecture relationships
- Verify menu fit and alignment after replacement

## Best Practices
- **Preserve Design Intent**: Always prioritize design integrity
- **Structural Consistency**: Maintain alignment, spacing, and hierarchy
- **Visual Feedback**: Verify each chunk visually before proceeding
- **Incremental Improvement**: Learn from each chunk to improve subsequent ones
- **Balance Automation & Control**: Let AI handle repetitive replacements but maintain oversight
- **Respect Content Relationships**: Keep related content consistent across chunks

Remember that text is never just text—it's a core design element that must work harmoniously with the overall composition. This chunk-based strategy allows you to methodically transform text while maintaining design integrity.`,
          },
        },
      ],
      description: "Systematic approach for replacing text in Figma designs",
    };
  }
);

// Set Multiple Text Contents Tool
tool(
  "set_multiple_text_contents",
  "Set the text of several text nodes, five at a time",
  {
    nodeId: z
      .string()
      .describe("The node they sit in; only reported back"),
    text: z
      .array(
        z.object({
          nodeId: z.string().describe("The ID of the text node"),
          text: z.string().describe("The replacement text"),
        })
      )
      .describe("Text node IDs and their new text"),
  },
  async ({ nodeId, text }) => {
    try {
      if (!text || text.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: "No text provided",
            },
          ],
        };
      }

      // Initial response to indicate we're starting the process
      const initialStatus = {
        type: "text" as const,
        text: `Starting text replacement for ${text.length} nodes. This will be processed in batches of 5...`,
      };

      // Track overall progress
      const totalToProcess = text.length;

      // Use the plugin's set_multiple_text_contents function with chunking
      const result = await sendCommandToFigma("set_multiple_text_contents", {
        nodeId,
        text,
      });

      // Cast the result to a specific type to work with it safely
      interface TextReplaceResult {
        success: boolean;
        nodeId: string;
        replacementsApplied?: number;
        replacementsFailed?: number;
        totalReplacements?: number;
        completedInChunks?: number;
        results?: Array<{
          success: boolean;
          nodeId: string;
          error?: string;
          originalText?: string;
          translatedText?: string;
        }>;
      }

      const typedResult = result as TextReplaceResult;

      // Format the results for display
      const progressText = `
      Text replacement completed:
      - ${typedResult.replacementsApplied || 0} of ${totalToProcess} successfully updated
      - ${typedResult.replacementsFailed || 0} failed
      - Processed in ${typedResult.completedInChunks || 1} batches
      `;

      // Detailed results
      const detailedResults = typedResult.results || [];
      const failedResults = detailedResults.filter(item => !item.success);

      // Create the detailed part of the response
      let detailedResponse = "";
      if (failedResults.length > 0) {
        detailedResponse = `\n\nNodes that failed:\n${failedResults.map(item =>
          `- ${item.nodeId}: ${item.error || "Unknown error"}`
        ).join('\n')}`;
      }

      return {
        content: [
          initialStatus,
          {
            type: "text" as const,
            text: progressText + detailedResponse,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting multiple text contents: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Annotation Conversion Strategy Prompt
server.prompt(
  "annotation_conversion_strategy",
  "Strategy for converting manual annotations to Figma's native annotations",
  () => {
    return {
      messages: [
        {
          role: "assistant",
          content: {
            type: "text",
            text: `# Automatic Annotation Conversion
            
## Process Overview

The process of converting manual annotations (numbered/alphabetical indicators with connected descriptions) to Figma's native annotations:

1. Get selected frame/component information
2. Scan and collect all annotation text nodes
3. Scan target UI elements (components, instances, frames)
4. Match annotations to appropriate UI elements
5. Apply native Figma annotations

## Step 1: Get Selection and Initial Setup

First, get the selected frame or component that contains annotations:

\`\`\`typescript
// Get the selected frame/component
const selection = await get_selection();
const selectedNodeId = selection[0].id

// Get available annotation categories for later use
const annotationData = await get_annotations({
  nodeId: selectedNodeId,
  includeCategories: true
});
const categories = annotationData.categories;
\`\`\`

## Step 2: Scan Annotation Text Nodes

Scan all text nodes to identify annotations and their descriptions:

\`\`\`typescript
// Get all text nodes in the selection
const textNodes = await scan_text_nodes({
  nodeId: selectedNodeId
});

// Filter and group annotation markers and descriptions

// Markers typically have these characteristics:
// - Short text content (usually single digit/letter)
// - Specific font styles (often bold)
// - Located in a container with "Marker" or "Dot" in the name
// - Have a clear naming pattern (e.g., "1", "2", "3" or "A", "B", "C")


// Identify description nodes
// Usually longer text nodes near markers or with matching numbers in path
  
\`\`\`

## Step 3: Scan Target UI Elements

Get all potential target elements that annotations might refer to:

\`\`\`typescript
// Scan for all UI elements that could be annotation targets
const targetNodes = await scan_nodes_by_types({
  nodeId: selectedNodeId,
  types: [
    "COMPONENT",
    "INSTANCE",
    "FRAME"
  ]
});
\`\`\`

## Step 4: Match Annotations to Targets

Match each annotation to its target UI element using these strategies in order of priority:

1. **Path-Based Matching**:
   - Look at the marker's parent container name in the Figma layer hierarchy
   - Remove any "Marker:" or "Annotation:" prefixes from the parent name
   - Find UI elements that share the same parent name or have it in their path
   - This works well when markers are grouped with their target elements

2. **Name-Based Matching**:
   - Extract key terms from the annotation description
   - Look for UI elements whose names contain these key terms
   - Consider both exact matches and semantic similarities
   - Particularly effective for form fields, buttons, and labeled components

3. **Proximity-Based Matching** (fallback):
   - Calculate the center point of the marker
   - Find the closest UI element by measuring distances to element centers
   - Consider the marker's position relative to nearby elements
   - Use this method when other matching strategies fail

Additional Matching Considerations:
- Give higher priority to matches found through path-based matching
- Consider the type of UI element when evaluating matches
- Take into account the annotation's context and content
- Use a combination of strategies for more accurate matching

## Step 5: Apply Native Annotations

Convert matched annotations to Figma's native annotations using batch processing:

\`\`\`typescript
// Prepare annotations array for batch processing
const annotationsToApply = Object.values(annotations).map(({ marker, description }) => {
  // Find target using multiple strategies
  const target = 
    findTargetByPath(marker, targetNodes) ||
    findTargetByName(description, targetNodes) ||
    findTargetByProximity(marker, targetNodes);
  
  if (target) {
    // Determine appropriate category based on content
    const category = determineCategory(description.characters, categories);

    // Determine appropriate additional annotationProperty based on content
    const annotationProperty = determineProperties(description.characters, target.type);
    
    return {
      nodeId: target.id,
      labelMarkdown: description.characters,
      categoryId: category.id,
      properties: annotationProperty
    };
  }
  return null;
}).filter(Boolean); // Remove null entries

// Apply annotations in batches using set_multiple_annotations
if (annotationsToApply.length > 0) {
  await set_multiple_annotations({
    nodeId: selectedNodeId,
    annotations: annotationsToApply
  });
}
\`\`\`


This strategy focuses on practical implementation based on real-world usage patterns, emphasizing the importance of handling various UI elements as annotation targets, not just text nodes.`
          },
        },
      ],
      description: "Strategy for converting manual annotations to Figma's native annotations",
    };
  }
);

// Instance Slot Filling Strategy Prompt
server.prompt(
  "swap_overrides_instances",
  "Guide to swap instance overrides between instances",
  () => {
    return {
      messages: [
        {
          role: "assistant",
          content: {
            type: "text",
            text: `# Swap Component Instance and Override Strategy

## Overview
This strategy enables transferring content and property overrides from a source instance to one or more target instances in Figma, maintaining design consistency while reducing manual work.

## Step-by-Step Process

### 1. Selection Analysis
- Use \`get_selection()\` to identify the parent component or selected instances
- For parent components, scan for instances with \`scan_nodes_by_types({ nodeId: "parent-id", types: ["INSTANCE"] })\`
- Identify custom slots by name patterns (e.g. "Custom Slot*" or "Instance Slot") or by examining text content
- Determine which is the source instance (with content to copy) and which are targets (where to apply content)

### 2. Extract Source Overrides
- Use \`get_instance_overrides()\` to extract customizations from the source instance
- This captures text content, property values, and style overrides
- Command syntax: \`get_instance_overrides({ nodeId: "source-instance-id" })\`
- Look for successful response like "Got component information from [instance name]"

### 3. Apply Overrides to Targets
- Apply captured overrides using \`set_instance_overrides()\`
- Command syntax:
  \`\`\`
  set_instance_overrides({
    sourceInstanceId: "source-instance-id", 
    targetNodeIds: ["target-id-1", "target-id-2", ...]
  })
  \`\`\`

### 4. Verification
- Verify results with \`get_node_info()\` or \`read_my_design()\`
- Confirm text content and style overrides have transferred successfully

## Key Tips
- Always join the appropriate channel first with \`join_channel()\`
- When working with multiple targets, check the full selection with \`get_selection()\`
- Preserve component relationships by using instance overrides rather than direct text manipulation`,
          },
        },
      ],
      description: "Strategy for transferring overrides between component instances in Figma",
    };
  }
);

// Set Layout Mode Tool
tool(
  "set_layout_mode",
  "Set a frame's auto layout direction and wrap",
  {
    nodeId: z.string().describe("The ID of the frame to modify"),
    layoutMode: z.enum(["NONE", "HORIZONTAL", "VERTICAL"]).describe("Layout mode for the frame"),
    layoutWrap: z.enum(["NO_WRAP", "WRAP"]).optional().describe("Whether the auto-layout frame wraps its children")
  },
  async ({ nodeId, layoutMode, layoutWrap }) => {
    try {
      const result = await sendCommandToFigma("set_layout_mode", {
        nodeId,
        layoutMode,
        layoutWrap: layoutWrap || "NO_WRAP"
      });
      const typedResult = result as { name: string };
      return {
        content: [
          {
            type: "text",
            text: `Set layout mode of frame "${typedResult.name}" to ${layoutMode}${layoutWrap ? ` with ${layoutWrap}` : ''}`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting layout mode: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Set Padding Tool
tool(
  "set_padding",
  "Set an auto-layout frame's padding",
  {
    nodeId: z.string().describe("The ID of the frame to modify"),
    paddingTop: z.number().optional().describe("Top padding value"),
    paddingRight: z.number().optional().describe("Right padding value"),
    paddingBottom: z.number().optional().describe("Bottom padding value"),
    paddingLeft: z.number().optional().describe("Left padding value"),
  },
  async ({ nodeId, paddingTop, paddingRight, paddingBottom, paddingLeft }) => {
    try {
      const result = await sendCommandToFigma("set_padding", {
        nodeId,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
      });
      const typedResult = result as { name: string };

      // Create a message about which padding values were set
      const paddingMessages = [];
      if (paddingTop !== undefined) paddingMessages.push(`top: ${paddingTop}`);
      if (paddingRight !== undefined) paddingMessages.push(`right: ${paddingRight}`);
      if (paddingBottom !== undefined) paddingMessages.push(`bottom: ${paddingBottom}`);
      if (paddingLeft !== undefined) paddingMessages.push(`left: ${paddingLeft}`);

      const paddingText = paddingMessages.length > 0
        ? `padding (${paddingMessages.join(', ')})`
        : "padding";

      return {
        content: [
          {
            type: "text",
            text: `Set ${paddingText} for frame "${typedResult.name}"`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting padding: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Set Axis Align Tool
tool(
  "set_axis_align",
  "Set an auto-layout frame's primary and counter axis alignment",
  {
    nodeId: z.string().describe("The ID of the frame to modify"),
    primaryAxisAlignItems: z
      .enum(["MIN", "MAX", "CENTER", "SPACE_BETWEEN"])
      .optional()
      .describe("Primary axis alignment (MIN/MAX = left/right in horizontal, top/bottom in vertical). Note: When set to SPACE_BETWEEN, itemSpacing will be ignored as children will be evenly spaced."),
    counterAxisAlignItems: z
      .enum(["MIN", "MAX", "CENTER", "BASELINE"])
      .optional()
      .describe("Counter axis alignment (MIN/MAX = top/bottom in horizontal, left/right in vertical)")
  },
  async ({ nodeId, primaryAxisAlignItems, counterAxisAlignItems }) => {
    try {
      const result = await sendCommandToFigma("set_axis_align", {
        nodeId,
        primaryAxisAlignItems,
        counterAxisAlignItems
      });
      const typedResult = result as { name: string };

      // Create a message about which alignments were set
      const alignMessages = [];
      if (primaryAxisAlignItems !== undefined) alignMessages.push(`primary: ${primaryAxisAlignItems}`);
      if (counterAxisAlignItems !== undefined) alignMessages.push(`counter: ${counterAxisAlignItems}`);

      const alignText = alignMessages.length > 0
        ? `axis alignment (${alignMessages.join(', ')})`
        : "axis alignment";

      return {
        content: [
          {
            type: "text",
            text: `Set ${alignText} for frame "${typedResult.name}"`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting axis alignment: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Set Layout Sizing Tool
tool(
  "set_layout_sizing",
  "Set an auto-layout frame's horizontal and vertical sizing",
  {
    nodeId: z.string().describe("The ID of the frame to modify"),
    layoutSizingHorizontal: z
      .enum(["FIXED", "HUG", "FILL"])
      .optional()
      .describe("Horizontal sizing mode (HUG for frames/text only, FILL for auto-layout children only)"),
    layoutSizingVertical: z
      .enum(["FIXED", "HUG", "FILL"])
      .optional()
      .describe("Vertical sizing mode (HUG for frames/text only, FILL for auto-layout children only)")
  },
  async ({ nodeId, layoutSizingHorizontal, layoutSizingVertical }) => {
    try {
      const result = await sendCommandToFigma("set_layout_sizing", {
        nodeId,
        layoutSizingHorizontal,
        layoutSizingVertical
      });
      const typedResult = result as { name: string };

      // Create a message about which sizing modes were set
      const sizingMessages = [];
      if (layoutSizingHorizontal !== undefined) sizingMessages.push(`horizontal: ${layoutSizingHorizontal}`);
      if (layoutSizingVertical !== undefined) sizingMessages.push(`vertical: ${layoutSizingVertical}`);

      const sizingText = sizingMessages.length > 0
        ? `layout sizing (${sizingMessages.join(', ')})`
        : "layout sizing";

      return {
        content: [
          {
            type: "text",
            text: `Set ${sizingText} for frame "${typedResult.name}"`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting layout sizing: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Set Item Spacing Tool
tool(
  "set_item_spacing",
  "Set the spacing between an auto-layout frame's children, and between wrapped rows",
  {
    nodeId: z.string().describe("The ID of the frame to modify"),
    itemSpacing: z.number().optional().describe("Distance between children. Note: This value will be ignored if primaryAxisAlignItems is set to SPACE_BETWEEN."),
    counterAxisSpacing: z.number().optional().describe("Distance between wrapped rows/columns. Only works when layoutWrap is set to WRAP.")
  },
  async ({ nodeId, itemSpacing, counterAxisSpacing}) => {
    try {
      const params: any = { nodeId };
      if (itemSpacing !== undefined) params.itemSpacing = itemSpacing;
      if (counterAxisSpacing !== undefined) params.counterAxisSpacing = counterAxisSpacing;
      
      const result = await sendCommandToFigma("set_item_spacing", params);
      const typedResult = result as { name: string, itemSpacing?: number, counterAxisSpacing?: number };

      let message = `Updated spacing for frame "${typedResult.name}":`;
      if (itemSpacing !== undefined) message += ` itemSpacing=${itemSpacing}`;
      if (counterAxisSpacing !== undefined) message += ` counterAxisSpacing=${counterAxisSpacing}`;

      return {
        content: [
          {
            type: "text",
            text: message,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting spacing: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// A tool to get Figma Prototyping Reactions from multiple nodes
tool(
  "get_reactions",
  "Get the prototype reactions (interactions) of nodes. The reaction_to_connector_strategy prompt shows how to draw them as FigJam connectors with create_connections",
  {
    nodeIds: z.array(z.string()).describe("Array of node IDs to get reactions from"),
  },
  async ({ nodeIds }): Promise<CallToolResult> => {
    try {
      const result = await sendCommandToFigma("get_reactions", { nodeIds });
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error getting reactions: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Create Connectors Tool
tool(
  "set_default_connector",
  "Choose the connector create_connections copies: the given one, else the one already set, else the first on the current page",
  {
    connectorId: z.string().optional().describe("A connector's ID")
  },
  async ({ connectorId }) => {
    try {
      const result = await sendCommandToFigma("set_default_connector", {
        connectorId
      });

      return {
        content: [
          {
            type: "text",
            text: `Default connector set: ${JSON.stringify(result)}`
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting default connector: ${error instanceof Error ? error.message : String(error)}`
          }
        ]
      };
    }
  }
);

// Connect Nodes Tool
tool(
  "create_connections",
  "Connect pairs of nodes with copies of the default connector, each with optional text",
  {
    connections: z.array(z.object({
      startNodeId: z.string().describe("ID of the starting node"),
      endNodeId: z.string().describe("ID of the ending node"),
      text: z.string().optional().describe("Optional text to display on the connector")
    })).describe("Array of node connections to create")
  },
  async ({ connections }) => {
    try {
      if (!connections || connections.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: "No connections provided"
            }
          ]
        };
      }

      const result = await sendCommandToFigma("create_connections", {
        connections
      });

      return {
        content: [
          {
            type: "text",
            text: `Created ${connections.length} connections: ${JSON.stringify(result)}`
          }
        ]
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error creating connections: ${error instanceof Error ? error.message : String(error)}`
          }
        ]
      };
    }
  }
);

// Set Focus Tool
tool(
  "set_focus",
  "Select a node and scroll the viewport to it",
  {
    nodeId: z.string().describe("The ID of the node to focus on"),
  },
  async ({ nodeId }) => {
    try {
      const result = await sendCommandToFigma("set_focus", { nodeId });
      const typedResult = result as { name: string; id: string };
      return {
        content: [
          {
            type: "text",
            text: `Focused on node "${typedResult.name}" (ID: ${typedResult.id})`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting focus: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Set Selections Tool
tool(
  "set_selections",
  "Select nodes and scroll the viewport to them",
  {
    nodeIds: z.array(z.string()).describe("Array of node IDs to select"),
  },
  async ({ nodeIds }) => {
    try {
      const result = await sendCommandToFigma("set_selections", { nodeIds });
      const typedResult = result as { selectedNodes: Array<{ name: string; id: string }>; count: number };
      return {
        content: [
          {
            type: "text",
            text: `Selected ${typedResult.count} nodes: ${typedResult.selectedNodes.map(node => `"${node.name}" (${node.id})`).join(', ')}`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting selections: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Strategy for converting Figma prototype reactions to connector lines
server.prompt(
  "reaction_to_connector_strategy",
  "Strategy for converting Figma prototype reactions to connector lines using the output of 'get_reactions'",
  () => {
    return {
      messages: [
        {
          role: "assistant",
          content: {
            type: "text",
            text: `# Strategy: Convert Figma Prototype Reactions to Connector Lines

## Goal
Process the JSON output from the \`get_reactions\` tool to generate an array of connection objects suitable for the \`create_connections\` tool. This visually represents prototype flows as connector lines on the Figma canvas.

## Input Data
You will receive JSON data from the \`get_reactions\` tool. This data contains an array of nodes, each with potential reactions. A typical reaction object looks like this:
\`\`\`json
{
  "trigger": { "type": "ON_CLICK" },
  "action": {
    "type": "NAVIGATE",
    "destinationId": "destination-node-id",
    "navigationTransition": { ... },
    "preserveScrollPosition": false
  }
}
\`\`\`

## Step-by-Step Process

### 1. Preparation & Context Gathering
   - **Action:** Call \`read_my_design\` on the relevant node(s) to get context about the nodes involved (names, types, etc.). This helps in generating meaningful connector labels later.
   - **Action:** Call \`set_default_connector\` **without** the \`connectorId\` parameter.
   - **Check Result:** Analyze the response from \`set_default_connector\`.
     - If it confirms a default connector is already set (e.g., "Default connector is already set"), proceed to Step 2.
     - If it indicates no default connector is set (e.g., "No default connector set..."), you **cannot** proceed with \`create_connections\` yet. Inform the user they need to manually copy a connector from FigJam, paste it onto the current page, select it, and then you can run \`set_default_connector({ connectorId: "SELECTED_NODE_ID" })\` before attempting \`create_connections\`. **Do not proceed to Step 2 until a default connector is confirmed.**

### 2. Filter and Transform Reactions from \`get_reactions\` Output
   - **Iterate:** Go through the JSON array provided by \`get_reactions\`. For each node in the array:
     - Iterate through its \`reactions\` array.
   - **Filter:** Keep only reactions where the \`action\` meets these criteria:
     - Has a \`type\` that implies a connection (e.g., \`NAVIGATE\`, \`OPEN_OVERLAY\`, \`SWAP_OVERLAY\`). **Ignore** types like \`CHANGE_TO\`, \`CLOSE_OVERLAY\`, etc.
     - Has a valid \`destinationId\` property.
   - **Extract:** For each valid reaction, extract the following information:
     - \`sourceNodeId\`: The ID of the node the reaction belongs to (from the outer loop).
     - \`destinationNodeId\`: The value of \`action.destinationId\`.
     - \`actionType\`: The value of \`action.type\`.
     - \`triggerType\`: The value of \`trigger.type\`.

### 3. Generate Connector Text Labels
   - **For each extracted connection:** Create a concise, descriptive text label string.
   - **Combine Information:** Use the \`actionType\`, \`triggerType\`, and potentially the names of the source/destination nodes (obtained from Step 1's \`read_my_design\` or by calling \`get_node_info\` if necessary) to generate the label.
   - **Example Labels:**
     - If \`triggerType\` is "ON\_CLICK" and \`actionType\` is "NAVIGATE": "On click, navigate to [Destination Node Name]"
     - If \`triggerType\` is "ON\_DRAG" and \`actionType\` is "OPEN\_OVERLAY": "On drag, open [Destination Node Name] overlay"
   - **Keep it brief and informative.** Let this generated string be \`generatedText\`.

### 4. Prepare the \`connections\` Array for \`create_connections\`
   - **Structure:** Create a JSON array where each element is an object representing a connection.
   - **Format:** Each object in the array must have the following structure:
     \`\`\`json
     {
       "startNodeId": "sourceNodeId_from_step_2",
       "endNodeId": "destinationNodeId_from_step_2",
       "text": "generatedText_from_step_3"
     }
     \`\`\`
   - **Result:** This final array is the value you will pass to the \`connections\` parameter when calling the \`create_connections\` tool.

### 5. Execute Connection Creation
   - **Action:** Call the \`create_connections\` tool, passing the array generated in Step 4 as the \`connections\` argument.
   - **Verify:** Check the response from \`create_connections\` to confirm success or failure.

This detailed process ensures you correctly interpret the reaction data, prepare the necessary information, and use the appropriate tools to create the connector lines.`
          },
        },
      ],
      description: "Strategy for converting Figma prototype reactions to connector lines using the output of 'get_reactions'",
    };
  }
);


// Define command types and parameters
type FigmaCommand =
  | "get_document_info"
  | "get_selection"
  | "get_node_info"
  | "get_nodes_info"
  | "read_my_design"
  | "create_rectangle"
  | "create_frame"
  | "create_text"
  | "set_fill_color"
  | "set_stroke_color"
  | "move_node"
  | "resize_node"
  | "delete_node"
  | "delete_multiple_nodes"
  | "get_styles"
  | "set_current_page"
  | "get_variables"
  | "get_local_components"
  | "get_components_by_page"
  | "set_documentation_links"
  | "create_component_instance"
  | "get_instance_overrides"
  | "set_instance_overrides"
  | "export_node_as_image"
  | "set_corner_radius"
  | "clone_node"
  | "set_text_content"
  | "scan_text_nodes"
  | "set_multiple_text_contents"
  | "get_annotations"
  | "set_annotation"
  | "set_multiple_annotations"
  | "scan_nodes_by_types"
  | "set_layout_mode"
  | "set_padding"
  | "set_axis_align"
  | "set_layout_sizing"
  | "set_item_spacing"
  | "run_script"
  | "get_reactions"
  | "set_default_connector"
  | "create_connections"
  | "set_focus"
  | "set_selections"
  | "set_image_fill"
  | "rename_node"
  | "create_section"
  | "set_parent"
  | "create_page"
  | "create_ellipse"
  | "create_svg"
  | "set_text_style"
  | "set_node_properties"
  | "set_effects"
  | "set_gradient_fill"
  | "create_slice"
  | "get_instance_properties"
  | "set_instance_properties"
  | "detach_instance"
  | "group_nodes"
  | "ungroup_node"
  | "boolean_operation"
  | "create_component_from_node"
  | "apply_style"
  | "bind_color_variable"
  | "check_design"
  | "export_variables";

type PluginMessage =
  | { type: "file"; fileName: string }
  | { type: "result"; id: string; result: unknown }
  | { type: "error"; id: string; error: string }
  | { type: "progress"; id: string; data: CommandProgressUpdate }
  | { type: "list_servers" };

const connectedFiles = (): string => [...files.values()].map((name) => JSON.stringify(name)).join(", ") || "none";

// A file's link ends with its name, with hyphens for spaces and signs, so names compare by letters and digits alone.
const comparableName = (name: string): string => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

function nameFrom(linkOrName: string): string {
  if (!URL.canParse(linkOrName)) return linkOrName;
  const { pathname } = new URL(linkOrName);
  return decodeURIComponent(pathname.slice(pathname.lastIndexOf("/") + 1));
}

function findFile(name: string): { socket: WebSocket; fileName: string } | null {
  const matches = [...files].filter(([, fileName]) => comparableName(fileName) === comparableName(name));
  if (matches.length > 1) {
    throw new AmbiguousFileError(
      `${matches.length} open files are named ${JSON.stringify(name)}. Close the plugin in the ones you don't want, or rename one and run its plugin again`
    );
  }
  return matches.length === 1 ? { socket: matches[0][0], fileName: matches[0][1] } : null;
}

// The ports in PORTS where something accepts a connection: the servers of other sessions, which the plugin then joins.
// A free port refuses, the expected answer, so only other failures are logged.
function livePorts(): Promise<number[]> {
  const probes = PORTS.map(
    (port) =>
      new Promise<number | null>((resolve) => {
        const probe = new Socket();
        probe.setTimeout(1000, () => {
          logger.warn("A port took over 1 s to accept a connection", { port });
          probe.destroy();
          resolve(null);
        });
        probe.once("error", (error: NodeJS.ErrnoException) => {
          if (error.code !== "ECONNREFUSED") logger.warn("Port check failed", { port, error: error.message });
          resolve(null);
        });
        probe.connect(port, "127.0.0.1", () => {
          probe.destroy();
          resolve(port);
        });
      })
  );
  return Promise.all(probes).then((ports) => ports.filter((port): port is number => port !== null));
}

// Any web page open on this computer reaches the port too, and could pose as a design file. Its origin doesn't tell: "null" is
// the plugin window's and a sandboxed page's alike. But no page can change its user agent, and the Figma app's names Figma.
function isFigma({ req }: { req: IncomingMessage }): boolean {
  const userAgent = req.headers["user-agent"] ?? "";
  if (/figma/i.test(userAgent)) return true;
  logger.warn("Refused a connection that isn't from the Figma app", { origin: req.headers.origin, userAgent });
  return false;
}

function listenOn(port: number): Promise<WebSocketServer> {
  return new Promise((resolve, reject) => {
    const wss = new WebSocketServer({ host: "127.0.0.1", port, verifyClient: isFigma });
    wss.once("listening", () => resolve(wss));
    wss.once("error", reject);
  });
}

// Takes the first free port in PORTS: other sessions' servers hold the ones before it.
async function listenForPlugins(): Promise<number> {
  for (const port of PORTS) {
    try {
      const wss = await listenOn(port);
      wss.on("connection", acceptPlugin);
      return port;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EADDRINUSE") throw error;
    }
  }
  throw new NoFreePortError(
    `Ports ${PORTS[0]}–${PORTS[PORTS.length - 1]} are all taken by other OpenFigma servers. End an agent session that used Figma, then try again`
  );
}

// The port is taken at the first call that needs Figma: there are ten, and most open sessions never use it
let listening: Promise<number> | null = null; // since when
function listen(): Promise<number> {
  listening ??= listenForPlugins().then(
    (port) => {
      logger.info("Listening for the OpenFigma plugin", { port });
      return Date.now();
    },
    (error: unknown) => {
      // Another session may end and leave its port to the next call
      listening = null;
      throw error;
    }
  );
  return listening;
}

// A plugin that runs already needs a moment to find a server that has just started to listen: it looks every 2 s
async function letPluginsConnect(isEnough: () => boolean): Promise<void> {
  const since = await listen();
  while (!isEnough() && Date.now() < since + 3000) await new Promise((resolve) => setTimeout(resolve, 250));
}

function acceptPlugin(socket: WebSocket): void {
  socket.send(JSON.stringify({ type: "hello", server: "openfigma", name: basename(process.cwd()), listsServers: true }));
  socket.on("message", (data) => {
    try {
      handlePluginMessage(socket, JSON.parse(data.toString()) as PluginMessage);
    } catch (error) {
      logger.error("Unreadable message from the plugin", { error: error instanceof Error ? error.message : String(error) });
    }
  });
  socket.on("close", () => {
    logger.info("Plugin disconnected", { fileName: files.get(socket) });
    files.delete(socket);
    for (const [id, request] of pendingRequests) {
      if (request.socket !== socket) continue;
      clearTimeout(request.timeout);
      pendingRequests.delete(id);
      request.reject(new FigmaFileNotConnectedError("The Figma plugin disconnected before answering"));
    }
  });
}

function handlePluginMessage(socket: WebSocket, message: PluginMessage): void {
  if (message.type === "file") {
    files.set(socket, message.fileName);
    logger.info("Plugin connected", { fileName: message.fileName });
    return;
  }
  if (message.type === "list_servers") {
    void livePorts().then((ports) => socket.send(JSON.stringify({ type: "servers", ports })));
    return;
  }
  const request = pendingRequests.get(message.id);
  if (!request) {
    logger.warn("Answer for a command that already timed out", { id: message.id, type: message.type });
    return;
  }
  if (message.type === "progress") {
    // Progress resets the timeout, so long operations only time out after 60 s without any.
    clearTimeout(request.timeout);
    request.lastActivity = Date.now();
    request.timeout = setTimeout(() => {
      if (!pendingRequests.delete(message.id)) return;
      logger.error("Command timed out after 60 s without progress", { id: message.id });
      request.reject(new FigmaCommandError("Request to Figma timed out"));
    }, 60000);
    logger.info("Progress", { command: message.data.commandType, progress: message.data.progress, message: message.data.message });
    return;
  }
  clearTimeout(request.timeout);
  pendingRequests.delete(message.id);
  if (message.type === "error") {
    // The plugin is updated apart from the server, so an older one can lack a command
    const update = message.error.startsWith("Unknown command") ? ". The plugin in Figma is older than this server: update it with `npx -y @mishafyi/openfigma-mcp plugin`, then run it again in the file" : "";
    request.reject(new FigmaCommandError(`${message.error}${update}`));
  } else request.resolve(message.result);
}

/** For whoever has no plugin running: many take the server alone, or start the plugin once and open the file again later */
const HOW_TO_START = `The plugin has to be started each time the file is opened: in the Figma desktop app, by the button “Start OpenFigma MCP” on the right if it has run in this file before, or by Plugins › Development › OpenFigma MCP${
  process.platform === "darwin" ? " (open_file does that)" : ""}. If that menu doesn't have it, close Figma and run \`npx -y @mishafyi/openfigma-mcp setup\``;

async function waitForFile(name: string, timeoutMs: number): Promise<string> {
  await listen();
  for (let waited = 0; ; waited += 250) {
    const file = findFile(name);
    if (file) return file.fileName;
    if (waited >= timeoutMs) {
      throw new FigmaFileNotConnectedError(
        `The OpenFigma plugin isn't running in a file named ${JSON.stringify(name)}. Connected files: ${connectedFiles()}. ${HOW_TO_START}`
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

// Function to send commands to Figma
async function sendCommandToFigma(
  command: FigmaCommand,
  params: unknown = {},
  timeoutMs: number = 30000
): Promise<unknown> {
  if (!currentFile) {
    await letPluginsConnect(() => false);
    throw new FigmaFileNotConnectedError(`Choose a file with join_channel first. Connected files: ${connectedFiles()}`);
  }
  const file = findFile(currentFile);
  if (!file) {
    throw new FigmaFileNotConnectedError(
      `The OpenFigma plugin in ${JSON.stringify(currentFile)} isn't connected. Connected files: ${connectedFiles()}. ${HOW_TO_START}`
    );
  }
  return new Promise((resolve, reject) => {
    const id = randomUUID();
    const timeout = setTimeout(() => {
      if (!pendingRequests.delete(id)) return;
      logger.error("Command to Figma timed out", { id, command, seconds: timeoutMs / 1000 });
      reject(new FigmaCommandError("Request to Figma timed out"));
    }, timeoutMs);
    pendingRequests.set(id, { resolve, reject, timeout, lastActivity: Date.now(), socket: file.socket });

    logger.info("Sending command to Figma", { command, id });
    file.socket.send(JSON.stringify({
      type: "command",
      id,
      command,
      params: { ...(params as Record<string, unknown>), commandId: id },
    }));
  });
}

// Set Image Fill Tool
tool(
  "set_image_fill",
  "Fill a node in Figma with an image from a local file path, a URL, or base64 data (replaces the node's existing fills)",
  {
    nodeId: z.string().describe("The ID of the node to fill"),
    imagePath: z
      .string()
      .optional()
      .describe(
        "Absolute path to a local image file, read by the MCP server (preferred: keeps image bytes out of the model context)"
      ),
    imageUrl: z
      .string()
      .optional()
      .describe(
        "Image URL, fetched by the MCP server (the Figma plugin cannot fetch arbitrary domains itself)"
      ),
    imageBase64: z
      .string()
      .optional()
      .describe(
        "Base64-encoded image data, with or without a data: URI prefix (only when the image exists nowhere else)"
      ),
    scaleMode: z
      .enum(["FILL", "FIT", "CROP", "TILE"])
      .optional()
      .describe("How the image fills the node (default: FILL)"),
  },
  async ({ nodeId, imagePath, imageUrl, imageBase64, scaleMode }) => {
    try {
      const sources = [imagePath, imageUrl, imageBase64].filter(
        (source) => source !== undefined && source !== ""
      );
      if (sources.length !== 1) {
        throw new Error("Provide exactly one of imagePath, imageUrl or imageBase64");
      }

      let base64Data: string;
      if (imagePath) {
        base64Data = (await readFile(imagePath)).toString("base64");
      } else if (imageUrl) {
        const response = await fetch(imageUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch image URL (HTTP ${response.status})`);
        }
        base64Data = Buffer.from(await response.arrayBuffer()).toString("base64");
      } else {
        base64Data = imageBase64.replace(/^data:[^;,]+;base64,/, "");
      }

      // ponytail: ~9 MB cap kept from the Talk to Figma relay's 16 MB frames; raise it once bigger images are tried
      // over the direct connection.
      if (base64Data.length > 12 * 1024 * 1024) {
        throw new Error("Image is too large (~9MB binary max); downscale it first");
      }

      const result = await sendCommandToFigma("set_image_fill", {
        nodeId,
        imageBase64: base64Data,
        scaleMode: scaleMode || "FILL",
      });
      const typedResult = result as {
        name: string;
        imageHash: string;
        imageWidth?: number;
        imageHeight?: number;
      };
      const sizeInfo = typedResult.imageWidth
        ? ` (${typedResult.imageWidth}x${typedResult.imageHeight})`
        : "";
      return {
        content: [
          {
            type: "text",
            text: `Set image fill of node "${typedResult.name}"${sizeInfo} with scale mode ${scaleMode || "FILL"
              }, imageHash: ${typedResult.imageHash}`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting image fill: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Rename Node Tool
tool(
  "rename_node",
  "Rename a node",
  {
    nodeId: z.string().describe("The ID of the node to rename"),
    name: z.string().describe("The new name for the node"),
  },
  async ({ nodeId, name }) => {
    try {
      const result = await sendCommandToFigma("rename_node", { nodeId, name });
      const typedResult = result as { previousName: string; name: string };
      return {
        content: [
          {
            type: "text",
            text: `Renamed node from "${typedResult.previousName}" to "${typedResult.name}"`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error renaming node: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Create Section Tool
tool(
  "create_section",
  "Create a section to group related content on the canvas",
  {
    x: z.number().describe("X position"),
    y: z.number().describe("Y position"),
    width: z.number().describe("Width of the section"),
    height: z.number().describe("Height of the section"),
    name: z.string().optional().describe("Optional name for the section"),
  },
  async ({ x, y, width, height, name }) => {
    try {
      const result = await sendCommandToFigma("create_section", {
        x,
        y,
        width,
        height,
        name: name || "Section",
      });
      const typedResult = result as { name: string; id: string };
      return {
        content: [
          {
            type: "text",
            text: `Created section "${typedResult.name}" with ID: ${typedResult.id}`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error creating section: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Set Parent Tool
tool(
  "set_parent",
  "Move a node into a new parent node (e.g. a section, frame or group). Preserves the node's absolute position unless x/y are provided",
  {
    nodeId: z.string().describe("The ID of the node to move"),
    parentId: z
      .string()
      .describe("The ID of the new parent node (must support children, e.g. a section, frame or group)"),
    x: z.number().optional().describe("Optional X position relative to the new parent"),
    y: z.number().optional().describe("Optional Y position relative to the new parent"),
    index: z
      .number()
      .optional()
      .describe("Optional child index to insert at (default: appended as last child)"),
  },
  async ({ nodeId, parentId, x, y, index }) => {
    try {
      const result = await sendCommandToFigma("set_parent", {
        nodeId,
        parentId,
        x,
        y,
        index,
      });
      const typedResult = result as {
        name: string;
        parentName: string;
        x?: number;
        y?: number;
      };
      return {
        content: [
          {
            type: "text",
            text: `Moved node "${typedResult.name}" into "${typedResult.parentName}" at (${typedResult.x}, ${typedResult.y})`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error setting parent: ${error instanceof Error ? error.message : String(error)
              }`,
          },
        ],
      };
    }
  }
);

// Tools whose Figma command takes the tool's arguments as they are; `summarize` turns the plugin's result into the
// tool's text.
function registerFigmaTool(
  name: FigmaCommand,
  description: string,
  shape: z.ZodRawShape,
  summarize: (result: Record<string, unknown>) => string
): void {
  tool(name, description, shape, async (args) => {
    try {
      const result = (await sendCommandToFigma(name, args)) as Record<string, unknown>;
      return { content: [{ type: "text" as const, text: summarize(result) }] };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: `Error in ${name}: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  });
}

registerFigmaTool(
  "create_page",
  "Create a page in the current document (a Starter-plan file is limited to 3 pages; Figma refuses more)",
  {
    name: z.string().describe("The page's name"),
    switchTo: z.boolean().optional().describe("Make it the current page"),
  },
  created("page")
);

registerFigmaTool(
  "create_ellipse",
  "Create an ellipse, circle, ring (stroke without fill) or arc",
  {
    x: z.number().describe("X position"),
    y: z.number().describe("Y position"),
    width: z.number().positive().describe("Width"),
    height: z.number().positive().describe("Height"),
    name: z.string().optional().describe("Layer name"),
    parentId: z.string().optional().describe("Parent node ID (default: current page)"),
    fillColor: rgbaColor.optional().describe("Fill colour; omit for an outline only"),
    strokeColor: rgbaColor.optional().describe("Stroke colour"),
    strokeWeight: z.number().positive().optional().describe("Stroke weight"),
    arcData: z
      .object({
        startingAngle: z.number().describe("Start angle in radians"),
        endingAngle: z.number().describe("End angle in radians"),
        innerRadius: z.number().min(0).max(1).describe("Hole size as a fraction of the radius (0 = solid)"),
      })
      .optional()
      .describe("Arc or donut"),
  },
  created("ellipse")
);

registerFigmaTool(
  "create_svg",
  "Create vector layers from SVG markup, like Figma's SVG import: lines, arrows, paths, icons",
  {
    svg: z.string().describe("A complete <svg> document"),
    x: z.number().describe("X position"),
    y: z.number().describe("Y position"),
    name: z.string().optional().describe("Layer name"),
    parentId: z.string().optional().describe("Parent node ID (default: current page)"),
  },
  created("SVG")
);

registerFigmaTool(
  "set_text_style",
  "Change an existing text node's font, size, alignment, line height, letter spacing or sizing, including text inside an instance",
  {
    nodeId: z.string().describe("The text node's ID"),
    ...textOptions,
    fontSize: z.number().positive().optional().describe("Font size"),
    textAutoResize: z.enum(["NONE", "WIDTH_AND_HEIGHT", "HEIGHT", "TRUNCATE"]).optional(),
  },
  asJson
);

registerFigmaTool(
  "set_node_properties",
  "Set a node's opacity, visibility, rotation, blend mode, clipping, lock, stroke alignment, dashes or corner smoothing; hiding a layer inside an instance is an override",
  {
    nodeId: z.string().describe("The node's ID"),
    opacity: z.number().min(0).max(1).optional(),
    visible: z.boolean().optional(),
    rotation: z.number().optional().describe("Degrees"),
    blendMode: z
      .enum([
        "PASS_THROUGH", "NORMAL", "DARKEN", "MULTIPLY", "LINEAR_BURN", "COLOR_BURN", "LIGHTEN", "SCREEN",
        "LINEAR_DODGE", "COLOR_DODGE", "OVERLAY", "SOFT_LIGHT", "HARD_LIGHT", "DIFFERENCE", "EXCLUSION", "HUE",
        "SATURATION", "COLOR", "LUMINOSITY",
      ])
      .optional(),
    clipsContent: z.boolean().optional().describe("Frames: hide children outside the bounds (crops an image inside)"),
    locked: z.boolean().optional(),
    strokeAlign: z.enum(["INSIDE", "OUTSIDE", "CENTER"]).optional(),
    dashPattern: z.array(z.number().min(0)).optional().describe("Dash and gap lengths, e.g. [4, 4]; [] for solid"),
    cornerSmoothing: z.number().min(0).max(1).optional().describe("0.6 matches iOS's continuous corners"),
  },
  asJson
);

registerFigmaTool(
  "set_effects",
  "Replace a node's effects with drop or inner shadows, layer or background blur, or Liquid Glass",
  {
    nodeId: z.string().describe("The node's ID"),
    effects: z
      .array(
        z.object({
          type: z.enum(["DROP_SHADOW", "INNER_SHADOW", "LAYER_BLUR", "BACKGROUND_BLUR", "GLASS"]),
          color: rgbaColor.optional().describe("Shadows: colour with opacity"),
          offset: z.object({ x: z.number(), y: z.number() }).optional().describe("Shadows: offset"),
          radius: z.number().min(0).optional().describe("Shadow blur, blur radius, or glass frost"),
          spread: z.number().optional().describe("Shadows: spread"),
          visible: z.boolean().optional(),
          lightIntensity: z.number().min(0).max(1).optional().describe("Glass: highlight intensity"),
          lightAngle: z.number().optional().describe("Glass: light angle in degrees"),
          refraction: z.number().min(0).max(1).optional().describe("Glass: refraction"),
          depth: z.number().min(1).optional().describe("Glass: depth"),
          dispersion: z.number().min(0).max(1).optional().describe("Glass: chromatic dispersion"),
        })
      )
      .describe("Effects in order; [] removes them all"),
  },
  asJson
);

registerFigmaTool(
  "set_gradient_fill",
  "Replace a node's fills with a linear, radial, angular or diamond gradient",
  {
    nodeId: z.string().describe("The node's ID"),
    gradientType: z.enum(["GRADIENT_LINEAR", "GRADIENT_RADIAL", "GRADIENT_ANGULAR", "GRADIENT_DIAMOND"]),
    stops: z
      .array(z.object({ position: z.number().min(0).max(1), color: rgbaColor }))
      .min(2)
      .describe("Colour stops from 0 to 1"),
    angle: z.number().optional().describe("Degrees: 0 runs left to right, 90 (default) top to bottom"),
  },
  asJson
);

registerFigmaTool(
  "create_slice",
  "Create a slice: an export region over whatever lies under it, to export with export_node_to_file",
  {
    x: z.number().describe("X position"),
    y: z.number().describe("Y position"),
    width: z.number().positive().describe("Width"),
    height: z.number().positive().describe("Height"),
    name: z.string().optional().describe("Layer name"),
    parentId: z.string().optional().describe("Parent node ID (default: current page)"),
  },
  created("slice")
);

registerFigmaTool(
  "get_instance_properties",
  "Get an instance's component properties (variants, booleans, text, instance swaps) with every allowed value, and its main component",
  { nodeId: z.string().describe("The instance's ID") },
  asJson
);

registerFigmaTool(
  "set_instance_properties",
  "Set an instance's component properties: variant values by name; boolean, text and instance-swap properties by their name with the #id suffix from get_instance_properties",
  {
    nodeId: z.string().describe("The instance's ID"),
    properties: z.record(z.string(), z.union([z.string(), z.boolean()])).describe('e.g. {"Style": "Glass", "Show Icon#12:3": false}'),
  },
  asJson
);

registerFigmaTool(
  "detach_instance",
  "Detach an instance into a plain frame (and any instances it sits in)",
  { nodeId: z.string().describe("The instance's ID") },
  asJson
);

registerFigmaTool(
  "group_nodes",
  "Group nodes",
  {
    nodeIds: z.array(z.string()).min(1).describe("Nodes to group"),
    parentId: z.string().optional().describe("Where the group goes (default: the first node's parent)"),
    name: z.string().optional().describe("Group name"),
  },
  asJson
);

registerFigmaTool(
  "ungroup_node",
  "Ungroup a group or frame, keeping its children",
  { nodeId: z.string().describe("The group's ID") },
  asJson
);

registerFigmaTool(
  "boolean_operation",
  "Combine shapes with union, subtract, intersect or exclude",
  {
    nodeIds: z.array(z.string()).min(2).describe("Shapes; subtract removes the rest from the first"),
    operation: z.enum(["UNION", "SUBTRACT", "INTERSECT", "EXCLUDE"]),
    parentId: z.string().optional().describe("Where the result goes (default: the first node's parent)"),
    name: z.string().optional().describe("Layer name"),
  },
  asJson
);

registerFigmaTool(
  "create_component_from_node",
  "Turn a frame or other node into a component, to reuse it as instances",
  { nodeId: z.string().describe("The node's ID") },
  asJson
);

registerFigmaTool(
  "apply_style",
  "Apply a local fill, stroke, text or effect style (IDs from get_styles)",
  {
    nodeId: z.string().describe("The node's ID"),
    styleId: z.string().describe("The style's ID"),
    kind: z.enum(["FILL", "STROKE", "TEXT", "EFFECT"]),
  },
  asJson
);

registerFigmaTool(
  "bind_color_variable",
  "Bind a node's fill or stroke colour to a local colour variable, by ID or by the name get_variables lists",
  {
    nodeId: z.string().describe("The node's ID"),
    property: z.enum(["fills", "strokes"]),
    variableId: z.string().optional().describe("The variable's ID"),
    variableName: z.string().optional().describe('The variable\'s name, e.g. "Labels/Primary"'),
    collection: z.string().optional().describe("The collection's name, when the variable name repeats"),
  },
  asJson
);

tool(
  "export_node_to_file",
  "Export a node or slice to a file on disk (PNG, JPG, SVG or PDF), keeping the image out of the conversation",
  {
    nodeId: z.string().describe("The node or slice to export"),
    path: z.string().describe("Absolute output path, including the file name"),
    format: z.enum(["PNG", "JPG", "SVG", "PDF"]).optional().describe("Default PNG"),
    scale: z.number().positive().optional().describe("PNG and JPG only; default 1"),
  },
  async ({ nodeId, path, format, scale }) => {
    try {
      const result = (await sendCommandToFigma("export_node_as_image", {
        nodeId,
        format: format || "PNG",
        scale: scale || 1,
      })) as { imageData: string; format: string };
      const bytes = Buffer.from(result.imageData, "base64");
      await writeFile(path, bytes);
      return {
        content: [{ type: "text" as const, text: `Exported ${nodeId} as ${result.format} to ${path} (${bytes.length} bytes)` }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: `Error in export_node_to_file: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

const inWords = (list: readonly string[]): string => new Intl.ListFormat("en").format(list);

tool(
  "export_variables",
  "Write the file's variables as code to a file on disk: CSS variables (each further mode as a class, such as .dark), the same with a Tailwind 4 theme, Swift for SwiftUI with colors that follow light and dark, or design tokens in the standard's JSON, a file per mode. An alias stays a reference to its variable; a number is in px unless its name or use has no unit",
  {
    path: z.string().describe("Absolute path of the file to write, such as /…/src/tokens.css"),
    format: z.enum(["css", "tailwind", "swift", "tokens"]),
    collection: z.string().optional().describe("Only the collections whose name contains this text"),
  },
  async ({ path, format, collection }) => {
    // Style Dictionary is big, and few sessions need it
    const { codeOf } = await import("./variables.js");
    const { files, collections, modes, variables } = await codeOf(await sendCommandToFigma("export_variables", { collection }, 120000), format);
    if (variables === 0) throw new NoVariablesError(`The file has no variables of its own${collection ? ` in a collection named like ${JSON.stringify(collection)}` : ""}`);
    const extension = extname(path);
    const written = files.map(({ suffix, text }) => ({ text, path: suffix === null ? path : `${path.slice(0, path.length - extension.length)}.${suffix}${extension}` }));
    await Promise.all(written.map((file) => writeFile(file.path, file.text)));
    return { content: [{ type: "text" as const, text: `Wrote ${counted(variables, "variable")} of ${counted(collections.length, "collection")} (${collections.join(", ")})${modes.length > 0 ? ` with the modes ${inWords(modes)}` : ""} to ${inWords(written.map((file) => file.path))}` }] };
  }
);

tool(
  "run_script",
  "Run a script in the file with Figma's Plugin API, in one call: draw or change a whole screen, lay out many local images, or read just the fields you need of many layers. Use it for anything past a few layers; the other tools take a call per layer. If the script throws, what it did until then stays.",
  {
    code: z.string().min(1).describe("The body of an async function, in JavaScript. It gets `figma`, the Plugin API, and `images`, the files of imagePaths as bytes, for figma.createImage(images[0]).hash in an IMAGE fill. Get a layer with await figma.getNodeByIdAsync(id), and load a font before setting text in it: await figma.loadFontAsync({ family, style }). Return plain values, such as the new layers' IDs, never a layer."),
    imagePaths: z.array(z.string()).max(50).optional().describe("Absolute paths of local PNG, JPG or GIF files, up to 4096 px a side, for `images`"),
  },
  async ({ code, imagePaths }) => {
    const images = await Promise.all((imagePaths ?? []).map(async (path) => (await readFile(path)).toString("base64")));
    return { content: [{ type: "text" as const, text: JSON.stringify(await sendCommandToFigma("run_script", { code, images }, 120000)) }] };
  }
);

tool(
  "check_design",
  "Find the texts nobody can read in the screens you drew: printed over another text, cut at the side, or running out of their box. Run it after each drawing and repair what it names; then look at the picture",
  { nodeIds: z.array(z.string()).min(1).optional().describe("The screens to check, or a page for all its screens (default: the selection)") },
  async ({ nodeIds }) => {
    const screens = (await sendCommandToFigma("check_design", { nodeIds }, 120000)) as unknown[];
    if (screens.length === 0) throw new NothingSelectedError("Nothing is selected in Figma. Give nodeIds, or select a screen");
    return { content: [{ type: "text" as const, text: reportOf(screens) }] };
  }
);

tool(
  "import_website",
  "Draw a web page as editable Figma layers: auto layout, real text, pictures, vectors and shadows, tied to the file's own variables and styles where they match. The page opens unseen in the Chrome, Edge or Brave on this computer, signed in nowhere; localhost works too. Each width becomes a frame in a new section. A long page takes a minute or more",
  {
    url: z.string().optional().describe("The page's address"),
    html: z.string().optional().describe("Or a page's HTML"),
    widths: z.array(z.number().int().min(200).max(4000)).min(1).max(4).optional().describe("The browser's widths in px (default 1440). Under 768 the page loads as on a phone"),
    selectors: z.array(z.string()).optional().describe("Only these elements, as CSS selectors, each in a frame of its own"),
    exclude: z.array(z.string()).optional().describe("Elements to leave out, as CSS selectors"),
    colorScheme: z.enum(["light", "dark"]).optional(),
    parentId: z.string().optional().describe("A page, section or frame to draw into, instead of a new section"),
    dryRun: z.boolean().optional().describe("Only say what would be drawn"),
  },
  async (page, { signal, sendNotification, _meta }) => {
    // The importer is big, and few sessions need it
    const { importWebsite } = await import("./website.js");
    const progressToken = _meta?.progressToken;
    const { text, frames } = await importWebsite(page, {
      runScript: (code, timeoutMs) => sendCommandToFigma("run_script", { code, images: [] }, timeoutMs),
      ScriptFailure: FigmaCommandError,
      ports: PORTS,
      signal,
      progress: (progress, message) => {
        if (progressToken === undefined) return;
        sendNotification({ method: "notifications/progress", params: { progressToken, progress, total: 100, message } })
          .catch((error: unknown) => logger.warn("Progress not sent", { error: String(error) }));
      },
      logger,
    });
    // Figma's font can be wider than the page's, and a line more than it had runs into the next text
    const check = frames.length === 0 ? "" : await sendCommandToFigma("check_design", { nodeIds: frames }, 120000).then(
      (screens) => `\n${reportOf(withoutScrolled(screens))}`,
      // The page is drawn all the same, also by a plugin older than the check
      (error: unknown) => `\nIts texts weren't checked: ${error instanceof Error ? error.message : String(error)}`
    );
    return { content: [{ type: "text" as const, text: `${text}${check}` }] };
  }
);

// The plugin's item, two menus deep: "Plugins › Development" in English, translated where Figma speaks another language
const FIND_ITEM = `on pluginItem()
  tell application "System Events" to tell process "Figma"
    repeat with perMenu in (get menu items of menu 1 of menu items of menu 1 of menu bar items of menu bar 1 whose name is "OpenFigma MCP")
      repeat with perEntry in perMenu
        if (count of perEntry) > 0 then return item 1 of perEntry
      end repeat
    end repeat
  end tell
  return missing value
end pluginItem
`;
// Figma answers a click only in front, where what the user types lands in it: some six seconds, longer while a big file loads
const BRING_TO_FRONT = 'tell application "Figma" to activate';
const CLICK_PLUGIN = `${FIND_ITEM}tell application "System Events" to click (my pluginItem())
delay 3`;
const GIVE_BACK = `on run {wasInFront}
  tell application "System Events" to set frontmost of process wasInFront to true
end run`;
// The menu offers the plugin once a file has loaded. From behind that shows only at times, as Figma renews its menu in front
const IS_OFFERED = `${FIND_ITEM}tell application "System Events" to set isRunning to exists process "Figma"
return isRunning and pluginItem() is not missing value`;
const BEFORE_OPENING = `tell application "System Events" to set wasInFront to name of first process whose frontmost is true
return {wasInFront, application "Figma" is running}`;
const FIGMA_LAUNCH_MS = 15_000;

async function askMacOS(script: string, ...args: string[]): Promise<string> {
  try {
    return (await run("osascript", ["-e", script, ...args])).stdout.trim();
  } catch (error) {
    const why = error instanceof Error && "stderr" in error ? String(error.stderr).trim() : String(error);
    if (why.includes("assistive access")) {
      throw new AbortError(new PluginStartError("macOS doesn't let this session click Figma's menu. Turn on the app it runs in under System Settings › Privacy & Security › Accessibility (System & App Protection Override since macOS 27.3), or start the plugin by hand: Plugins › Development › OpenFigma MCP."));
    }
    throw new PluginStartError(`Couldn't start the plugin from Figma's menu (Plugins › Development › OpenFigma MCP): ${why}`);
  }
}

/** Leaves Figma the time to launch, or less when its menu is ready before */
async function waitForLaunch(): Promise<void> {
  for (const end = Date.now() + FIGMA_LAUNCH_MS; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, 500))) {
    if (await isOffered()) return;
  }
}

/** How long nobody has touched keyboard or mouse, which macOS counts in nanoseconds */
const idleMs = async (): Promise<number> => Number(/"HIDIdleTime" = (\d+)/.exec((await run("ioreg", ["-c", "IOHIDSystem"])).stdout)?.[1]) / 1e6;

const isOffered = async (): Promise<boolean> => (await askMacOS(IS_OFFERED)) === "true";

/** Starts the plugin in the file Figma shows, gives the screen back and waits for the file `name` to connect; its name in Figma */
async function startPlugin(name: string, wasInFront: string): Promise<string> {
  await untilStill(idleMs, { stillMs: 1500, mostMs: 10_000, everyMs: 200 });
  await askMacOS(BRING_TO_FRONT);
  try {
    if (!(await untilSteady(isOffered, 300))) {
      throw new PluginStartError("Figma's menu doesn't offer the plugin in this file. Start it by hand: Plugins › Development › OpenFigma MCP");
    }
    await askMacOS(CLICK_PLUGIN);
  } finally {
    await askMacOS(GIVE_BACK, wasInFront);
  }
  // A big file takes its time, and a second click meanwhile would break the start
  return waitForFile(name, 15_000);
}

if (process.platform === "darwin") {
  tool(
    "open_file",
    "Open a Figma file in the Figma desktop app, start the OpenFigma plugin in it and work on it (macOS). Use it when join_channel says the plugin isn't running. Once nobody types, it brings Figma to the front for some six seconds, longer for a big file or when Figma has to launch first: ask the user to leave keyboard and mouse alone meanwhile",
    { link: z.string().regex(/^https:\/\/(www\.)?figma\.com\/(design|file|board)\/\w+/, "not a file's link, such as https://www.figma.com/design/<key>/<name>").describe("The file's link (https://www.figma.com/design/…)") },
    async ({ link }) => {
      await letPluginsConnect(() => findFile(nameFrom(link)) !== null);
      const open = findFile(nameFrom(link));
      if (open) {
        currentFile = open.fileName;
        return { content: [{ type: "text" as const, text: `Working on ${currentFile}` }] };
      }
      const [, , key] = new URL(link).pathname.split("/");
      const { findPlugin, settingsFile } = await import("./setup.js");
      const settings = settingsFile();
      if (settings !== null && existsSync(settings) && findPlugin(settings) === null) {
        throw new PluginStartError("Figma doesn't have the plugin yet. `npx -y @mishafyi/openfigma-mcp setup` adds it");
      }
      // Asked before the link opens, as Figma comes to the front by itself when it gets one
      const [wasInFront, running] = (await askMacOS(BEFORE_OPENING)).split(", ");
      // Without the link's node-id: Figma would select that layer or page, and a stray Delete key take it away
      await run("open", ["-g", `figma://file/${key}`]);
      if (running === "false") await waitForLaunch();
      // Once more, in case the click was lost: another open file's menu looks the same
      currentFile = await pRetry(() => startPlugin(nameFrom(link), wasInFront), {
        retries: 1,
        minTimeout: 1000,
        factor: 1,
        onFailedAttempt: ({ message, attemptNumber, retriesLeft }) =>
          logger.warn("Plugin not started yet, retrying", { attempt: attemptNumber, retriesLeft, error: message }),
      });
      return { content: [{ type: "text" as const, text: `Working on ${currentFile}` }] };
    }
  );
}

// Choose the file this session's commands go to
tool(
  "join_channel",
  "Choose the Figma file to work on, by its link or its name. Waits up to 10 seconds for the OpenFigma plugin running in that file to connect",
  {
    channel: z.string().describe("The file's link (https://www.figma.com/design/…) or its name in Figma"),
  },
  async ({ channel }) => {
    try {
      currentFile = await waitForFile(nameFrom(channel), 10000);
      return {
        content: [
          {
            type: "text",
            text: `Working on ${currentFile}`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error joining channel: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      };
    }
  }
);

// Start the server
async function main() {
  try {
    updateSavedPlugin();
  } catch (error) {
    // The server works with the older plugin too
    logger.error("The saved Figma plugin couldn't be updated", { folder: SAVED_PLUGIN, error: error instanceof Error ? error.message : String(error) });
  }

  // Start the MCP server with stdio transport
  server.server.oninitialized = started;
  await server.connect(watch(withNumbers(new StdioServerTransport(), schemaOf)));
  // The SDK doesn't end the process when the session is gone, and the plugin's port would keep it, and itself, taken
  process.stdin.on("end", () => process.exit(0));
  logger.info("OpenFigma MCP server running on stdio");
}

async function newestVersion(): Promise<string> {
  const answer = await pRetry(() => fetch("https://registry.npmjs.org/@mishafyi/openfigma-mcp/latest", { signal: AbortSignal.timeout(5000) }), { retries: 1 });
  return z.object({ version: z.string() }).parse(await answer.json()).version;
}

// `openfigma-mcp doctor` listens as a server does, and says what keeps an agent from a file
if (process.argv[2] === "doctor") {
  const [{ examine }, { agentsHere, isFigmaOpen, settingsFile }] = await Promise.all([import("./doctor.js"), import("./setup.js")]);
  const { lines, isHealthy } = await examine({
    version,
    folder: SAVED_PLUGIN,
    settings: settingsFile(),
    newest: newestVersion,
    agents: agentsHere,
    listen: async () => {
      const port = await listenForPlugins();
      logger.info("Listening for the OpenFigma plugin", { port });
      return port;
    },
    isFigmaOpen,
    connected: () => [...files.values()],
    // The plugin asks for new servers every 2 s
    waitMs: 15_000,
  });
  console.log(lines.join("\n"));
  process.exit(isHealthy ? 0 : 1);
}

// Run the server
main().catch(error => {
  logger.error("OpenFigma MCP server failed to start", { error: error instanceof Error ? error.message : String(error) });
  process.exit(1);
});



