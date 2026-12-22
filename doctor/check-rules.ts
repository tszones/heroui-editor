import { lineAt, parseCss, type Rule } from './css.ts';
import type { Problem } from './problem.ts';
import { readText } from './project.ts';

/**
 * HeroUI and Tailwind keep their styles in layers, so a plain rule for all
 * buttons beats every one of them. Only rules that visibly break the editor
 * count; a link color or a font does not.
 */
const breaking: { selector: RegExp; property: RegExp; error: boolean }[] = [
  { selector: /^\*$/, property: /^(margin|padding)/, error: true },
  {
    selector: /^button$/,
    property: /^(padding|background|border|width|height|min-|display)/,
    error: true,
  },
  {
    selector: /^h[1-3]$/,
    property: /^(font-size|color|margin)/,
    error: false,
  },
  {
    selector: /^(#root|#app|body|html|:root)$/,
    property: /^text-align$/,
    error: false,
  },
];

/** The parts between commas; `:is(h1, h2)` is one part. */
function selectorsOf(prelude: string) {
  let text = prelude;
  while (/\([^()]+\)/.test(text)) text = text.replace(/\([^()]+\)/g, '()');
  return text.split(',').map((part) => part.trim());
}

function brokenBy({ prelude, parents, declarations }: Rule) {
  if (parents.some((parent) => !/^@(media|supports)\b/.test(parent))) return [];
  return selectorsOf(prelude).flatMap((selector) => {
    return breaking
      .filter(
        (entry) =>
          entry.selector.test(selector) &&
          declarations.some(({ name }) => entry.property.test(name))
      )
      .map(({ error }) => ({ selector, error }));
  });
}

export function checkPageRules(file: string): Problem[] {
  const css = readText(file);
  const found = parseCss(css).rules.flatMap((rule) =>
    brokenBy(rule).map((entry) => ({
      ...entry,
      line: lineAt(css, rule.start),
    }))
  );
  const [first] = [...found].sort((a, b) => Number(b.error) - Number(a.error));
  if (!first) return [];
  return [
    {
      id: 'page-rules',
      severity: first.error ? 'error' : 'warning',
      file,
      line: first.line,
      values: {
        rules: [...new Set(found.map(({ selector }) => selector))].join(', '),
      },
    },
  ];
}

/** shadcn/ui gives other meanings to names that HeroUI uses too. */
export function checkSharedNames(file: string): Problem[] {
  const css = readText(file);
  const declarations = parseCss(css)
    .rules.filter(({ prelude }) => prelude.split(/,\s*/).includes(':root'))
    .flatMap((rule) => rule.declarations);
  const find = (wanted: string) =>
    declarations.find(({ name }) => name === wanted);
  const muted = find('--muted');
  if (!muted || !find('--muted-foreground')) return [];
  return [
    {
      id: 'colors-shared-names',
      severity: 'error',
      file,
      line: lineAt(css, muted.start),
      values: { names: find('--accent') ? '--accent, --muted' : '--muted' },
    },
  ];
}
