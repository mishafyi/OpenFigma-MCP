/**
 * For tests, as a preload: servers and plugin window meet on ports of their own. The real ones belong to the agent sessions on
 * this computer, and a plugin running in Figma would join a test's server there.
 */
import { plugin } from "bun";

plugin({
  name: "test ports",
  setup: (build) => {
    build.onLoad({ filter: /[\\/]src[\\/]ports\.ts$/ }, () => ({ contents: "export const PORTS = Array.from({ length: 10 }, (_, i) => 3955 + i);", loader: "ts" }));
  },
});
