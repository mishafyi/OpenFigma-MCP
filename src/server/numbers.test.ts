import { expect, test } from "bun:test";
import { sessionWithFigma } from "./fake-figma.js";

// Some agents write 1 as "1", and every drawing failed: https://github.com/arinspunk/claude-talk-to-figma-mcp/issues/84
test("a number that comes as text is taken as the number it is", async () => {
  const { call, commands, client, close } = await sessionWithFigma({ create_frame: () => ({ id: "1:2", name: "Frame" }), set_fill_color: () => ({ id: "1:2", name: "Frame" }) });
  try {
    await call("create_frame", { x: "10", y: "-4.5", width: "100", height: 50 });
    await call("set_fill_color", { nodeId: "1:2", r: "1", g: "0.5", b: 0 });
    expect(commands[0]).toMatchObject({ command: "create_frame", params: { x: 10, y: -4.5, width: 100, height: 50 } });
    expect(commands[1]).toMatchObject({ params: { color: { r: 1, g: 0.5, b: 0 } } });
    for (const x of ["ten", "", null, true]) expect((await call("create_frame", { x, y: 0, width: 1, height: 1 })).isError).toBe(true);
    expect(commands).toHaveLength(2);
    expect((await client.listTools()).tools.find(({ name }) => name === "create_frame")?.inputSchema.properties?.x).toMatchObject({ type: "number" });
  } finally {
    await close();
  }
}, 20000);
