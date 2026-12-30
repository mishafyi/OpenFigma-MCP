/** For tests: the plugin's code.js against a stand-in for Figma */
import { readFileSync } from "node:fs";

const CODE = readFileSync(new URL("../plugin/code.js", import.meta.url), "utf8");
type Message = Record<string, unknown> & { type: string };

/** `layers` by ID, what an earlier run `stored`, and `more` of Figma's API where a test needs it */
export function plugin(layers: Record<string, object>, stored: Record<string, unknown> = {}, more: object = {}) {
  const sent: Message[] = [];
  const ui = {
    // The window answers a pause at once; everything else is kept for the test
    postMessage: (message: Message) => (message.type === "yield" ? void ui.onmessage({ type: "yield-done", id: message.id }) : void sent.push(message)),
    resize: () => undefined,
    onmessage: async (_: Message): Promise<void> => undefined,
  };
  const figma = {
    ui,
    showUI: () => undefined,
    on: () => undefined,
    root: { name: "My app" },
    clientStorage: { getAsync: async (key: string) => stored[key], setAsync: async (key: string, value: unknown) => void (stored[key] = value) },
    getNodeByIdAsync: async (id: string) => layers[id] ?? null,
    loadFontAsync: async () => undefined,
    mixed: Symbol("mixed"),
    base64Decode: (text: string) => new Uint8Array(Buffer.from(text, "base64")),
    ...more,
  };
  new Function("figma", "__html__", CODE)(figma, "");
  const run = async (command: string, params: object): Promise<Message | undefined> => {
    await ui.onmessage({ type: "execute-command", id: "1", command, params });
    return sent.at(-1);
  };
  return { run, sent, stored, tell: (message: Message) => ui.onmessage(message) };
}
