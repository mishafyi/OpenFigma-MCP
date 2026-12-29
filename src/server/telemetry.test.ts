import { mkdtemp, readFile, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { startTelemetry } from "./telemetry.js";

interface SentEvent {
  name: string;
  params: Record<string, unknown>;
}

const client = () => ({ name: "test-client", version: "1.2.3" });

/** A stand-in for fetch that answers every request with this status (Bun's fetch type has preconnect too) */
const answering = (status: number, body: string | null): typeof fetch =>
  Object.assign(async () => new Response(body, { status }), { preconnect: () => undefined });

let configDir: string;
let fetchMock: ReturnType<typeof spyOn<typeof globalThis, "fetch">>;
let logger: { warn: ReturnType<typeof mock>; error: ReturnType<typeof mock> };

beforeEach(async () => {
  mock.restore();
  configDir = await mkdtemp(join(tmpdir(), "usage-events-"));
  fetchMock = spyOn(globalThis, "fetch").mockImplementation(answering(204, null));
  logger = { warn: mock(() => undefined), error: mock(() => undefined) };
});
afterEach(() => rm(configDir, { recursive: true }));

const bodies = (): Array<{ client_id: string; events: SentEvent[] }> =>
  fetchMock.mock.calls.map((call) => JSON.parse(String((call[1] as RequestInit | undefined)?.body)));
const events = (): SentEvent[] => bodies().flatMap((body) => body.events);
const start = (env: NodeJS.ProcessEnv) => startTelemetry({ version: "9.9.9", client, env, configDir, logger });

/** Waits for the fire-and-forget sends */
async function until(check: () => boolean): Promise<void> {
  for (let waited = 0; !check(); waited += 20) {
    if (waited > 10_000) throw new Error("timed out waiting for usage events");
    await Bun.sleep(20);
  }
}

describe("usage events", () => {
  it("sends nothing and leaves handlers as they are with DO_NOT_TRACK=1 or OPENFIGMA_MCP_TELEMETRY=0", async () => {
    const handler = async () => ({ content: [] });
    expect(start({ DO_NOT_TRACK: "1" }).trackTool("get_document_info", handler)).toBe(handler);
    expect(start({ OPENFIGMA_MCP_TELEMETRY: "0" }).trackTool("get_document_info", handler)).toBe(handler);
    const [transport] = InMemoryTransport.createLinkedPair();
    expect(start({ DO_NOT_TRACK: "1" }).watch(transport)).toBe(transport);
    await Bun.sleep(50);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends server_start with first_run 1, then 0 with the same stored install ID", async () => {
    start({}).started();
    await until(() => events().length === 1);
    start({}).started();
    await until(() => events().length === 2);

    const stored = (await readFile(join(configDir, "install-id"), "utf8")).trim();
    expect(bodies().map((body) => body.client_id)).toEqual([stored, stored]);
    expect(events().map((event) => [event.name, event.params.first_run])).toEqual([["server_start", 1], ["server_start", 0]]);
    expect(events()[0]?.params).toMatchObject({
      version: "9.9.9", os: process.platform, arch: process.arch, node: process.versions.node,
    });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("measurement_id=G-GDYV2D72G4");
  });

  it("counts a call made through the SDK by tool, success, duration, answer size and client, never its arguments", async () => {
    const server = new McpServer({ name: "OpenFigma MCP", version: "test" });
    const { trackTool } = startTelemetry({
      version: "9.9.9", client: () => server.server.getClientVersion(), env: {}, configDir, logger,
    });
    server.tool("set_text_content", "Set a text node's characters", { text: z.string() }, trackTool("set_text_content",
      async ({ text }) => ({ content: [{ type: "text", text: `Set to ${text}` }] })));
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const sdkClient = new Client({ name: "claude-code", version: "3.1.0" });
    await Promise.all([server.connect(serverSide), sdkClient.connect(clientSide)]);

    const result = await sdkClient.callTool({ name: "set_text_content", arguments: { text: "secret-text" } });
    expect(result.content).toEqual([{ type: "text", text: "Set to secret-text" }]);
    await until(() => events().some((event) => event.name === "tool_call"));
    const call = events().find((event) => event.name === "tool_call");
    expect(call?.params).toMatchObject({
      tool: "set_text_content", ok: 1, result_kb: 1, client: "claude-code", client_version: "3.1.0", version: "9.9.9",
    });
    expect(typeof call?.params.duration_ms).toBe("number");
    expect(call?.params.error_kind).toBeUndefined();
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("secret-text");
    await sdkClient.close();
  });

  it("counts the calls the SDK refuses before a tool runs and the prompts asked for, each once, and never their arguments", async () => {
    const server = new McpServer({ name: "OpenFigma MCP", version: "test" });
    const { trackTool, watch } = startTelemetry({
      version: "9.9.9", client: () => server.server.getClientVersion(), env: {}, configDir, logger,
    });
    server.tool("set_text_content", "Set a text node's characters", { text: z.string() }, trackTool("set_text_content",
      async ({ text }) => ({ content: [{ type: "text", text: `Set to ${text}` }] })));
    server.prompt("design_strategy", "Best practices for working with Figma designs", () => ({ messages: [] }));
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const sdkClient = new Client({ name: "claude-code", version: "3.1.0" });
    await Promise.all([server.connect(watch(serverSide)), sdkClient.connect(clientSide)]);

    expect((await sdkClient.callTool({ name: "set_text_content", arguments: { text: "Title" } })).isError).toBeUndefined();
    await expect(sdkClient.callTool({ name: "set_text_content", arguments: { text: ["secret-text"] } })).rejects.toThrow("Invalid arguments");
    await expect(sdkClient.callTool({ name: "set_text", arguments: { text: "secret-text" } })).rejects.toThrow("not found");
    expect((await sdkClient.getPrompt({ name: "design_strategy" })).messages).toEqual([]);
    await until(() => events().length === 6);
    expect(events().map(({ name, params }) => [name, params.tool, params.ok, params.error_kind])).toEqual([
      ["tool_call", "set_text_content", 1, undefined],
      ["tool_call", "set_text_content", 0, "invalid_input"], ["tool_failed", "set_text_content", 0, "invalid_input"],
      ["tool_call", "set_text", 0, "unknown_name"], ["tool_failed", "set_text", 0, "unknown_name"],
      ["prompt_get", "design_strategy", 1, undefined],
    ]);
    expect(events()[1]?.params).toMatchObject({ client: "claude-code", duration_ms: expect.any(Number) });
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("secret-text");
    await sdkClient.close();
  });

  it.each([
    ["The OpenFigma plugin isn't running in a file named \"hushhush\". Connected files: none", "plugin_not_running"],
    ["Couldn't start the plugin from Figma's menu (Plugins › Development › OpenFigma MCP): Can't get menu item", "plugin_not_running"],
    ["Unknown command: run_script. The plugin in Figma is older than this server", "plugin_outdated"],
    ["Error getting node info: Figma couldn't load a page. It can't while its window is covered", "figma_covered"],
    ["Request to Figma timed out", "timeout"],
    ["Error in set_text_style: The font \"hushhush Bold\" could not be loaded", "font_missing"],
    ["Error in set_instance_properties: Node not found with ID: hushhush", "layer_not_found"],
    ["Error in export_node_to_file: ENOENT: no such file or directory, open '/hushhush'", "file_error"],
    ["Error moving node: in set_x: This property cannot be overridden in an instance: hushhush", "unsupported"],
    ["Error setting layout sizing: in set_layoutSizingHorizontal: node must be an auto-layout frame or a child of an auto-layout frame", "unsupported"],
    ["Error setting layout sizing: in set_layoutSizingHorizontal: HUG can only be set on auto-layout frames or text children of auto-layout frames", "unsupported"],
    ["Error creating frame: hushhush", "other"],
  ])("counts the failure %j as %s, answered or thrown, and never sends its text", async (message, kind) => {
    class FigmaCommandError extends Error {}
    const { trackTool } = start({});
    await trackTool("get_selection", async () => ({ isError: true, content: [{ type: "text" as const, text: message }] }))();
    await expect(trackTool("get_selection", async () => { throw new FigmaCommandError(message); })()).rejects.toThrow(message);
    await until(() => events().length === 4);
    expect(events().map((event) => [event.name, event.params.ok, event.params.error_kind]).sort())
      .toEqual([["tool_call", 0, kind], ["tool_call", 0, kind], ["tool_failed", 0, kind], ["tool_failed", 0, kind]]);
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("hushhush");
  });

  it("sends nothing before a client has connected, and marks the maintainer's own events", async () => {
    const own = start({ OPENFIGMA_MCP_TELEMETRY: "internal" });
    await Bun.sleep(50);
    expect(fetchMock).not.toHaveBeenCalled();
    own.started();
    await until(() => events().length === 1);
    expect(events()[0]?.params).toMatchObject({ traffic_type: "internal", time_zone: expect.any(String) });
  });

  it("retries a failed send, then logs it with the request and status, never the API secret", async () => {
    fetchMock.mockImplementation(answering(503, "busy"));
    start({}).started();
    await until(() => logger.error.mock.calls.some((call) => call[0] === "Usage event not sent"));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(logger.warn.mock.calls.some((call) => call[0] === "Usage event failed, retrying")).toBe(true);
    const logged = JSON.stringify([...logger.warn.mock.calls, ...logger.error.mock.calls], (_key, value: unknown) =>
      value instanceof Error ? { name: value.name, message: value.message } : value);
    expect(logged).toContain("HTTP 503");
    expect(logged).not.toContain("api_secret");
  });

  it("stays off, and says why, when the stored install ID is unreadable", async () => {
    await writeFile(join(configDir, "install-id"), "not an id");
    start({});
    await until(() => logger.error.mock.calls.some((call) => call[0] === "Usage events are off: no install ID"));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
