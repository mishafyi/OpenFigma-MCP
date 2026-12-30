import { defineConfig } from 'tsup';
import { writeNotices } from './scripts/notices';

export default defineConfig({
  entry: ['src/server/server.ts'],
  format: ['esm'],
  clean: true,
  outDir: 'dist',
  target: 'node18',
  // The website importer and Style Dictionary load when a tool needs them, each from a file of its own
  splitting: true,
  metafile: true,
  // Some of what they bring along is CommonJS, which asks for require()
  banner: { js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);" },
  onSuccess: async () => writeNotices('dist'),
});
