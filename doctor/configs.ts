import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readText } from './project.ts';

export const configs = {
  next: /^next\.config\./,
  astro: /^astro\.config\./,
  vite: /^vite\.config\./,
  postcss: /^(postcss\.config\.|\.postcssrc)/,
};

export function readConfig(directory: string, pattern: RegExp) {
  const name = readdirSync(directory).find((file) => pattern.test(file));
  return { name, text: name ? readText(join(directory, name)) : '' };
}
