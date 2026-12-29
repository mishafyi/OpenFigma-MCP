import {
  Bold,
  Button,
  Container,
  IconUnread16,
  Link,
  LoadingIndicator,
  Muted,
  render,
  Stack,
  Tabs,
  Text,
  Toggle,
  VerticalSpace,
} from "@create-figma-plugin/ui";
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { track } from "./analytics";
import { countOpenings, pause, receiveFromFigma, resume, sendToFigma, watchConnection } from "./sessions";
import type { Connection, Session } from "./sessions";

class WindowMarkupError extends Error {}

function statusText({ paused, sessions, activity }: Connection): string {
  if (paused) return "Paused. No session can reach this file.";
  if (sessions.length === 0) return "No Claude Code session is using OpenFigma yet. Sessions show up here as they start.";
  return activity ?? `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"} can edit this file`;
}

function SessionRow({ port, name, busy, percent }: Session): JSX.Element {
  return (
    <div class="session" role="listitem">
      <div>{busy ? <LoadingIndicator /> : <IconUnread16 color="success" />}</div>
      <div class="line">{name}</div>
      <Muted>{percent === null ? port : `${percent}%`}</Muted>
    </div>
  );
}

function ConnectionTab(connection: Connection): JSX.Element {
  const { fileName, paused, sessions } = connection;
  return (
    <Container space="medium">
      <VerticalSpace space="small" />
      <div class="line">
        <Bold>{fileName}</Bold>
      </div>
      <div role="status">
        <Muted>{statusText(connection)}</Muted>
      </div>
      <VerticalSpace space="extraSmall" />
      <div role="list">
        {sessions.map((session) => (
          <SessionRow key={session.port} {...session} />
        ))}
      </div>
      <VerticalSpace space="extraSmall" />
      {paused ? (
        <Button fullWidth onClick={resume}>
          Resume
        </Button>
      ) : (
        <Button fullWidth secondary onClick={pause}>
          Pause
        </Button>
      )}
      <VerticalSpace space="medium" />
    </Container>
  );
}

function AboutTab({ counting }: Connection): JSX.Element {
  return (
    <Container space="medium">
      <VerticalSpace space="medium" />
      <Stack space="medium">
        <Text>
          Lets Claude Code sessions read and edit this file through MCP. Built on{" "}
          <Link href="https://github.com/grab/cursor-talk-to-figma-mcp" target="_blank">
            Talk to Figma
          </Link>
          .
        </Text>
        <Text>
          <Bold>How to use</Bold>
        </Text>
        <Text>1. Add the OpenFigma MCP server to Claude Code.</Text>
        <Text>2. Run this plugin in the file. It connects to every running session by itself.</Text>
        <Text>3. Give your agent this file’s link, or its name.</Text>
        <Toggle value={counting === true} disabled={counting === null} onValueChange={countOpenings}>
          <Text>Count my openings of this plugin anonymously in Google Analytics. Nothing else is sent.</Text>
        </Toggle>
      </Stack>
      <VerticalSpace space="large" />
    </Container>
  );
}

function PluginWindow(connection: Connection): JSX.Element {
  const [tab, setTab] = useState("Connection");
  return (
    <Tabs
      value={tab}
      onValueChange={setTab}
      options={[
        { value: "Connection", children: <ConnectionTab {...connection} /> },
        { value: "About", children: <AboutTab {...connection} /> },
      ]}
    />
  );
}

const root = document.getElementById("root");
if (!root) throw new WindowMarkupError("index.html has no #root to draw the window in");
const draw = render(PluginWindow);
watchConnection((connection) => draw(root, { ...connection }));
new ResizeObserver(() => sendToFigma({ type: "resize", height: root.offsetHeight })).observe(root);
window.onmessage = ({ data }: MessageEvent<{ pluginMessage?: Parameters<typeof receiveFromFigma>[0] }>) => {
  if (data.pluginMessage) receiveFromFigma(data.pluginMessage);
};
void track("plugin_open", {});
