/** Some agents write a number as text, "10" for 10, and the SDK then refuses the whole call. These are put right before it looks */
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
import type { JSONRPCMessage } from "@modelcontextprotocol/sdk/types.js";

/** What matters here of a tool's JSON Schema */
export interface Schema {
  readonly type?: unknown;
  readonly properties?: Readonly<Record<string, Schema>>;
  readonly items?: Schema;
}

/** `value`, with each text that is a number as that number where `schema` asks for one */
function numbered(schema: Schema | undefined, value: unknown): unknown {
  if (schema?.type === "number" || schema?.type === "integer") {
    return typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)) ? Number(value) : value;
  }
  if (Array.isArray(value)) return value.map((each) => numbered(schema?.items, each));
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(Object.entries(value).map(([key, each]) => [key, numbered(schema?.properties?.[key], each)]));
}

/** `transport`, with the numbers in each call's arguments put right by the tool's schema */
export function withNumbers(transport: Transport, schemaOf: (tool: string) => Schema | undefined): Transport {
  const read = (message: JSONRPCMessage): JSONRPCMessage =>
    "method" in message && message.method === "tools/call"
      ? { ...message, params: { ...message.params, arguments: numbered(schemaOf(String(message.params?.name)), message.params?.arguments) } }
      : message;
  const reading: Transport = {
    start: () => {
      transport.onclose = () => reading.onclose?.();
      transport.onerror = (error) => reading.onerror?.(error);
      transport.onmessage = (message, extra) => reading.onmessage?.(read(message), extra);
      return transport.start();
    },
    send: (message, options) => transport.send(message, options),
    close: () => transport.close(),
  };
  return reading;
}
