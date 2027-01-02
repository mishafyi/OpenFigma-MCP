/** One port for each agent session's server. The plugin's window may connect to these alone: manifest.json lists them too */
export const PORTS: readonly number[] = Array.from({ length: 10 }, (_, i) => 3155 + i);
