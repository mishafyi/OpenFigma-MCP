/**
 * Anonymous usage events, sent to the project's Google Analytics 4 property over the Measurement Protocol (README,
 * "Usage analytics"): server_start at launch and tool_call for each call, never a call's arguments, its result or an
 * error's text. DO_NOT_TRACK=1 or OPENFIGMA_MCP_TELEMETRY=0 turns them off. The plugin sends its own events
 * (src/plugin/ui.html) to the same stream.
 */
import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import { dirname, join } from "path";
import pRetry, { AbortError } from "p-retry";
import type { CallToolResult, Implementation } from "@modelcontextprotocol/sdk/types.js";

const MEASUREMENT_URL = "https://www.google-analytics.com/mp/collect?measurement_id=G-GDYV2D72G4";
// Write-only: it adds events to this stream and can't read or change the property. Google: rotate it if spam arrives.
const API_SECRET = "VYCI9ULMRnWzxTDuoWDK5w";

type ToolHandler<P extends unknown[]> = (...params: P) => CallToolResult | Promise<CallToolResult>;

/** A tool's handler, counted: one tool_call event per call */
export type TrackTool = <P extends unknown[]>(tool: string, handler: ToolHandler<P>) => ToolHandler<P>;

type Log = (message: string, fields: Record<string, unknown>) => void;

interface TelemetryOptions {
  readonly version: string;
  /** The connected client's name and version, once it has given them */
  readonly client: () => Implementation | undefined;
  readonly env: NodeJS.ProcessEnv;
  /** The folder that keeps the install ID */
  readonly configDir: string;
  readonly logger: { readonly warn: Log; readonly error: Log };
}

/** An install ID file that holds something else: the file and how its content starts */
class InstallIdError extends Error {
  constructor(readonly file: string, readonly contentStart: string) {
    super(`${file} holds no install ID`);
    this.name = "InstallIdError";
  }
}

/** An event Google answered with a status that isn't 2xx: the request and the status */
class HttpStatusError extends Error {
  constructor(readonly url: string, readonly status: number, statusText: string) {
    super(`POST ${url}: HTTP ${status} ${statusText}`);
    this.name = "HttpStatusError";
  }
}

/** An event that got no answer on any attempt (a network error or a timeout): the request and why */
class RequestFailedError extends Error {
  constructor(readonly url: string, cause: unknown) {
    super(`POST ${url}: ${cause instanceof Error ? cause.message : String(cause)}`, { cause });
    this.name = "RequestFailedError";
  }
}

/** The stored install ID, or a new one stored on the first run */
async function installId(file: string): Promise<{ id: string; firstRun: boolean }> {
  const stored = await readFile(file, "utf8").catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  });
  if (stored === undefined) {
    const id = randomUUID();
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, id);
    return { id, firstRun: true };
  }
  const id = stored.trim();
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new InstallIdError(file, stored.slice(0, 40));
  return { id, firstRun: false };
}

/** One event's body. 5xx answers, network errors and timeouts retry with backoff, a warning each. */
async function post(body: string, warn: Log): Promise<void> {
  try {
    await pRetry(
      async () => {
        const response = await fetch(`${MEASUREMENT_URL}&api_secret=${API_SECRET}`, {
          method: "POST",
          body,
          signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok) {
          const error = new HttpStatusError(MEASUREMENT_URL, response.status, response.statusText);
          throw response.status >= 500 ? error : new AbortError(error);
        }
      },
      {
        retries: 2,
        minTimeout: 1000,
        onFailedAttempt: (error) => {
          if (error.retriesLeft > 0) {
            warn("Usage event failed, retrying", {
              url: MEASUREMENT_URL, attempt: error.attemptNumber, retriesLeft: error.retriesLeft, error: error.message,
            });
          }
        },
      }
    );
  } catch (error) {
    if (error instanceof HttpStatusError) throw error;
    throw new RequestFailedError(MEASUREMENT_URL, error);
  }
}

export function startTelemetry(options: TelemetryOptions): { trackTool: TrackTool } {
  if (options.env.DO_NOT_TRACK === "1" || options.env.OPENFIGMA_MCP_TELEMETRY === "0") {
    return { trackTool: (_tool, handler) => handler };
  }
  const file = join(options.configDir, "install-id");
  const install = installId(file).catch((error: unknown) => {
    options.logger.error("Usage events are off: no install ID", { file, error });
    return undefined;
  });
  const sessionId = Date.now();
  let lastEventAt = sessionId;

  const send = (name: string, params: Record<string, string | number>): void => {
    // Google counts engagement as the time since the previous event
    const engagement = Math.max(1, Date.now() - lastEventAt);
    lastEventAt = Date.now();
    const client = options.client();
    install
      .then(async (found) => {
        if (found === undefined) return;
        await post(
          JSON.stringify({
            client_id: found.id,
            events: [
              {
                name,
                params: {
                  session_id: sessionId,
                  engagement_time_msec: engagement,
                  version: options.version,
                  os: process.platform,
                  arch: process.arch,
                  node: process.versions.node,
                  ...(client === undefined
                    ? {}
                    : { client: client.name.slice(0, 100), client_version: client.version.slice(0, 100) }),
                  ...params,
                },
              },
            ],
          }),
          options.logger.warn
        );
      })
      .catch((error: unknown) => options.logger.error("Usage event not sent", { event: name, error }));
  };

  // install never rejects: a failure has turned the events off above
  void install.then((found) => {
    if (found !== undefined) send("server_start", { first_run: found.firstRun ? 1 : 0 });
  });

  return {
    trackTool: (tool, handler) => async (...params) => {
      const started = performance.now();
      const duration = (): number => Math.round(performance.now() - started);
      try {
        const result = await handler(...params);
        send("tool_call", {
          tool,
          ok: result.isError ? 0 : 1,
          duration_ms: duration(),
          result_kb: Math.ceil(JSON.stringify(result.content).length / 1024),
          ...(result.isError ? { error_kind: "tool_error" } : {}),
        });
        return result;
      } catch (error) {
        send("tool_call", {
          tool,
          ok: 0,
          duration_ms: duration(),
          error_kind: error instanceof Error && error.name === "TimeoutError" ? "timeout" : "other",
          error_type: error instanceof Error ? error.constructor.name : typeof error,
        });
        throw error;
      }
    },
  };
}
