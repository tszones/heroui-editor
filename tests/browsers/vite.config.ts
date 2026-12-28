import { fileURLToPath } from 'node:url';
import { mergeConfig, type UserConfig } from 'vite';
import siteConfig from '../../vite.config.ts';

/** Builds only the test page, with the same aliases and CSS as the site. */
const { root: _root, plugins, ...shared } = siteConfig as UserConfig;
const keep = (plugins ?? []).flat(3).filter((plugin) => {
  const name =
    plugin && typeof plugin === 'object' && 'name' in plugin ? plugin.name : '';
  return name.startsWith('vite:') || name.startsWith('@tailwindcss') || name === 'heroui-component-css';
});

export default mergeConfig(shared, {
  root: fileURLToPath(new URL('./page', import.meta.url)),
  plugins: keep,
  build: { emptyOutDir: true },
} satisfies UserConfig);
