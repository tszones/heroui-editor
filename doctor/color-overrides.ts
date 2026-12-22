import { type Declaration, lineAt, parseCss, withoutSpans } from './css.ts';

/**
 * HeroUI stays light until `<html>` gets its dark class. A stylesheet that
 * changes these variables with the computer's setting instead leaves light menus
 * with light text. Starters do that, and `heroui-editor-pro add` checks it too.
 */
const herouiColors = new Set(
  `accent accent-foreground background background-secondary background-tertiary
  border danger danger-foreground default default-foreground field-background
  field-border field-foreground field-placeholder focus foreground link muted
  overlay overlay-foreground segment segment-foreground separator success
  success-foreground surface surface-foreground surface-secondary
  surface-secondary-foreground surface-tertiary surface-tertiary-foreground
  warning warning-foreground`
    .split(/\s+/)
    .map((name) => `--${name}`)
);

/** Values nobody chose: they come with create-next-app and create-vite. */
const starterValues = new Set([
  '--background: #0a0a0a',
  '--foreground: #ededed',
  '--accent: #c084fc',
  '--border: #2e303a',
]);

export type ColorOverride = {
  name: string;
  value: string;
  line: number;
  /** Exactly what a starter wrote, so removing it loses nobody's work. */
  starter: boolean;
};
type Found = ColorOverride & Declaration;

function isPageRoot(selector: string) {
  return /(^|[\s,])(:root|html|body)(?![\w-])/.test(selector);
}

function find(css: string): Found[] {
  return parseCss(css).rules.flatMap((rule) => {
    const around = [...rule.parents, rule.prelude];
    if (!around.some((text) => /prefers-color-scheme/.test(text))) return [];
    if (!around.some((text) => !text.startsWith('@') && isPageRoot(text)))
      return [];
    const names = new Set(rule.declarations.map(({ name }) => name));
    // A whole theme that follows the computer is a choice, not a leftover.
    if (names.has('--surface') && names.has('--overlay')) return [];
    return rule.declarations
      .filter(({ name }) => herouiColors.has(name))
      .map((declaration) => ({
        ...declaration,
        line: lineAt(css, declaration.start),
        starter: starterValues.has(
          `${declaration.name}: ${declaration.value.toLowerCase()}`
        ),
      }));
  });
}

/** HeroUI variables that follow the computer's color scheme. */
export function findColorOverrides(css: string): ColorOverride[] {
  return find(css).map(({ name, value, line, starter }) => ({
    name,
    value,
    line,
    starter,
  }));
}

/** The same text without the starter's values. Everything else stays. */
export function withoutStarterColors(css: string) {
  const text = withoutSpans(
    css,
    find(css).filter(({ starter }) => starter)
  );
  return text === css ? css : withoutEmptiedSchemes(css, text);
}

/** Drop the media blocks this emptied, not ones that were empty before. */
function withoutEmptiedSchemes(before: string, after: string) {
  const isEmpty =
    /@media\s*\(\s*prefers-color-scheme[^{]*\{\s*(?:[^{}]*\{\s*\}\s*)?\}\s*?\n?(?:[ \t]*\n)?/g;
  if (isEmpty.test(before)) return after;
  return after.replace(isEmpty, '');
}

/** Pages styled with `dark:` need the dark background those values give them. */
export function usesDarkClasses(source: string) {
  return /[\s"'`]dark:[\w[-]/.test(source);
}
