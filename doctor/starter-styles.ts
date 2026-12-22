import { createHash } from 'node:crypto';
import { parseCss, withoutSpans } from './css.ts';
import type { Problem } from './problem.ts';
import { readText } from './project.ts';
import { withStyleImports } from './style-imports.ts';

/**
 * Demo styles that come with a starter and were not edited, without imports,
 * white space and the kind of quotes. The guide replaces them, so nobody's work is in there.
 */
const starters = new Set([
  '71f57c450e61', // create-vite 9, react-ts
  'bdb112d180cd', // create-vite 9, react
  '2928ebb116b8', // create-vite 5 to 8
  'be972c7a9f48', // create-next-app without Tailwind CSS, app folder
  '7a88ca69eaa3', // create-next-app without Tailwind CSS, pages folder
]);

export function isStarterStyles(css: string) {
  const own = withoutSpans(css, parseCss(css).imports)
    .replace(/\s+/g, '')
    .replaceAll("'", '"')
    .toLowerCase();
  const hash = createHash('sha1').update(own).digest('hex');
  return starters.has(hash.slice(0, 12));
}

function onlyImports(css: string) {
  const imports = parseCss(css).imports.map(
    ({ start, end }) => `${css.slice(start, end)}\n`
  );
  return withStyleImports(imports.join(''));
}

export function checkStarterStyles(file: string): Problem[] {
  if (!isStarterStyles(readText(file))) return [];
  return [
    {
      id: 'starter-styles',
      severity: 'error',
      file,
      line: 1,
      values: { lines: withStyleImports('').trim() },
      repair: onlyImports,
    },
  ];
}
