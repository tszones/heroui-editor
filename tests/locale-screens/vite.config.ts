import { fileURLToPath } from 'node:url';
import { mergeConfig, type UserConfig } from 'vite';
import browserConfig from '../browsers/vite.config.ts';

/** Builds this page the way `tests/browsers` builds its own. */
export default mergeConfig(browserConfig as UserConfig, {
  root: fileURLToPath(new URL('.', import.meta.url)),
} satisfies UserConfig);
