import { fileURLToPath } from 'node:url';
import { build } from 'vite';

/**
 * Builds the test page into the given folder. It is a program of its own
 * because a build takes over 1 GB, which only goes away with the process.
 */
await build({
  configFile: fileURLToPath(new URL('./vite.config.ts', import.meta.url)),
  logLevel: 'error',
  build: {
    outDir: process.argv[2],
    minify: false,
    reportCompressedSize: false,
  },
});
