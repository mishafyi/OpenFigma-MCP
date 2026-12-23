import { setClientId, track } from "./analytics";

// Each OpenFigma MCP server (one per Claude Code session or script) listens on its own port in this range. The plugin
// connects to every one that answers and tells it which file it runs in; manifest.json lists the same ports.
const PORTS = Array.from({ length: 10 }, (_, i) => 3155 + i);
const RETRY_MS = 2000;

interface Progress {
  progress: number;
  message: string;
}

interface Command {
  port: number;
  socket: WebSocket;
  name: string;
  startedAt: number;
  progress: Progress | null;
}

type ServerMessage =
  | { type: "hello"; server: string; name: string; listsServers?: boolean }
  | { type: "command"; id: string; command: string; params: unknown }
  | { type: "servers"; ports: number[] };

type FigmaMessage =
  | { type: "yield"; id: string }
  | { type: "auto-connect"; fileName: string }
  | { type: "command-result"; id: string; result: unknown }
  | { type: "command-error"; id: string; error: string }
  | ({ type: "command_progress"; commandId: string } & Progress)
  | { type: "analytics-client-id"; clientId: string };

export interface Session {
  port: number;
  name: string;
  busy: boolean;
  percent: number | null;
}

export interface Connection {
  fileName: string;
  paused: boolean;
  sessions: Session[];
  activity: string | null;
}

let fileName = "";
let paused = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null; // the next pass over every port
let changed: (connection: Connection) => void = () => undefined;
const sockets = new Map<number, WebSocket>(); // port → connection, while connecting or connected
const names = new Map<number, string>(); // port → session name, once its server has said hello
const listingPorts = new Set<number>(); // ports whose server lists the others
const commands = new Map<string, Command>(); // running commands by id

function connection(): Connection {
  const running = [...commands.values()];
  return {
    fileName,
    paused,
    sessions: [...names]
      .sort(([a], [b]) => a - b)
      .map(([port, name]) => {
        const command = running.find((candidate) => candidate.port === port);
        return { port, name, busy: command !== undefined, percent: command?.progress?.progress ?? null };
      }),
    activity: running.find((command) => command.progress)?.progress?.message ?? null,
  };
}

const update = (): void => changed(connection());

/** Calls `listener` now and whenever what the window shows changes. */
export function watchConnection(listener: (connection: Connection) => void): void {
  changed = listener;
  update();
}

export function sendToFigma(pluginMessage: Record<string, unknown>): void {
  parent.postMessage({ pluginMessage }, "*");
}

const isServerMessage = (value: unknown): value is ServerMessage =>
  typeof value === "object" && value !== null && "type" in value;

function receiveFromServer(port: number, socket: WebSocket, text: string): void {
  let message: unknown;
  try {
    message = JSON.parse(text);
  } catch (error) {
    console.error(`Unreadable message from port ${port}:`, error);
    return;
  }
  if (!isServerMessage(message)) return;
  if (message.type === "hello") {
    // Whatever else listens on these ports isn't an OpenFigma server.
    if (message.server !== "openfigma") {
      socket.close();
      return;
    }
    names.set(port, message.name);
    if (message.listsServers) listingPorts.add(port);
    // Servers before 0.7 look the file up by fileKey, so they find it by its name too.
    socket.send(JSON.stringify({ type: "file", fileName, fileKey: fileName }));
    void track("channel_join", { port });
    update();
  } else if (message.type === "command") {
    commands.set(message.id, { port, socket, name: message.command, startedAt: Date.now(), progress: null });
    sendToFigma({ type: "execute-command", id: message.id, command: message.command, params: message.params });
    update();
  } else if (message.type === "servers") {
    message.ports.forEach(connect);
  }
}

function connect(port: number): void {
  if (paused || sockets.has(port)) return;
  const socket = new WebSocket(`ws://localhost:${port}`);
  sockets.set(port, socket);
  socket.onmessage = (event) => receiveFromServer(port, socket, String(event.data));
  socket.onclose = () => {
    sockets.delete(port);
    listingPorts.delete(port);
    if (names.delete(port)) {
      console.warn(`Session on port ${port} disconnected`);
      update();
    }
    // With no connected server to list the others, the plugin tries every port itself, one pass at a time.
    if (!paused && listingPorts.size === 0 && retryTimer === null) {
      retryTimer = setTimeout(() => {
        retryTimer = null;
        if (listingPorts.size === 0) PORTS.forEach(connect);
      }, RETRY_MS);
    }
  };
}

export function resume(): void {
  paused = false;
  PORTS.forEach(connect);
  update();
}

export function pause(): void {
  paused = true;
  sockets.forEach((socket) => socket.close());
  update();
}

// A server that lists the others is asked which ports have servers, instead of the plugin trying every port:
// Chrome logs each refused WebSocket in the console, and no code can hide that line.
setInterval(() => {
  const [port] = listingPorts;
  if (!paused && port !== undefined) sockets.get(port)?.send(JSON.stringify({ type: "list_servers" }));
}, RETRY_MS);

/** Sends a command's progress, result or error back to the session that sent the command. */
function reply(id: string, message: Record<string, unknown>): void {
  const socket = commands.get(id)?.socket;
  if (socket?.readyState !== WebSocket.OPEN) {
    console.error(`The session that sent command ${id} is gone, so its reply is dropped`);
    return;
  }
  socket.send(JSON.stringify({ id, ...message }));
}

function finish(id: string, outcome: Record<string, string | number>): void {
  const command = commands.get(id);
  if (!command) return;
  commands.delete(id);
  void track("command_executed", {
    command_name: command.name,
    duration_ms: Date.now() - command.startedAt,
    ...outcome,
  });
  update();
}

export function receiveFromFigma(message: FigmaMessage): void {
  switch (message.type) {
    case "yield":
      sendToFigma({ type: "yield-done", id: message.id });
      break;
    case "auto-connect":
      fileName = message.fileName;
      resume();
      break;
    case "command-result":
      reply(message.id, { type: "result", result: message.result });
      finish(message.id, { success: 1 });
      break;
    case "command-error":
      reply(message.id, { type: "error", error: message.error });
      finish(message.id, { success: 0, error_message: message.error.slice(0, 100) });
      break;
    case "command_progress": {
      reply(message.commandId, { type: "progress", data: message });
      const command = commands.get(message.commandId);
      if (command) commands.set(message.commandId, { ...command, progress: message });
      update();
      break;
    }
    case "analytics-client-id":
      setClientId(message.clientId);
      break;
  }
}
