import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";

const SERVER = fileURLToPath(new URL("./server.ts", import.meta.url));

test("the server ends with its session, so a closed session doesn't keep a port", async () => {
  const server = Bun.spawn([process.execPath, SERVER], { env: { ...process.env, OPENFIGMA_MCP_TELEMETRY: "0" }, stdin: "pipe", stdout: "ignore", stderr: "pipe" });
  try {
    const log = server.stderr.getReader();
    let started = "";
    while (!started.includes("running on stdio")) started += new TextDecoder().decode((await log.read()).value);
    server.stdin.end();
    expect(await Promise.race([server.exited, Bun.sleep(5000).then(() => "still running")])).toBe(0);
  } finally {
    server.kill();
  }
}, 20000);
