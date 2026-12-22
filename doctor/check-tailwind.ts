import { join } from 'node:path';
import { buildsWithWebpack } from './check-versions.ts';
import { addCommand } from './commands.ts';
import { configs, readConfig } from './configs.ts';
import { readImports, withoutScriptComments } from './modules.ts';
import type { Problem } from './problem.ts';
import type { Project } from './project.ts';

/** A config can take its plugins from a file or package this does not read. */
function borrowsPlugins(text: string, packages: RegExp) {
  return readImports(text).some(
    ({ path }) => path.startsWith('.') || packages.test(path)
  );
}

/** Tailwind runs as a plugin of the bundler, not on its own. */
export function checkTailwindRuns(project: Project): Problem[] {
  const { directory, root, framework, manifest } = project;
  if (framework === 'unknown') return [];
  const kind =
    framework === 'next' || framework === 'astro' ? framework : 'vite';
  const config = readConfig(directory, configs[kind]);
  // PostCSS also finds a config at the top of the repository.
  const postcss = [directory, root].map(
    (place) => readConfig(place, configs.postcss).text
  );
  const code = withoutScriptComments(config.text);
  const plugins = JSON.stringify({ ...manifest, dependencies: 0 });
  const runs =
    postcss.some((text) =>
      /@tailwindcss\/postcss/.test(withoutScriptComments(text))
    ) ||
    /"postcss":\{.*@tailwindcss\/postcss/.test(plugins) ||
    /@tailwindcss\/(vite|webpack)/.test(code) ||
    (/@tailwindcss\/turbopack/.test(code) && !buildsWithWebpack(project)) ||
    /tailwindcss(\/cli)?(@\S+)? .*(-i|--input)\b/.test(
      Object.values(manifest.scripts ?? {}).join('\n')
    );
  const unsure =
    borrowsPlugins(config.text, /^@(?!tailwindcss|vitejs).*config/) ||
    postcss.some((text) => borrowsPlugins(text, /./));
  if (runs || unsure) return [];
  const plugin = kind === 'next' ? '@tailwindcss/postcss' : '@tailwindcss/vite';
  return [
    {
      id: 'tailwind-not-running',
      severity: 'error',
      file: join(directory, config.name ?? 'package.json'),
      line: 1,
      values: {
        plugin,
        config:
          kind === 'next'
            ? 'postcss.config.mjs'
            : (config.name ?? 'vite.config.ts'),
        command: addCommand(project, plugin),
      },
    },
  ];
}
