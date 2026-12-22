import { THEME_TOKEN_GROUPS } from '../../lib/theme-token-defs.ts';

const tokens = [
  ...new Set([
    ...THEME_TOKEN_GROUPS.flatMap(({ tokens }) => tokens),
    '--surface-secondary-foreground',
    '--surface-tertiary-foreground',
    '--segment-foreground',
    '--surface-shadow',
    '--overlay-shadow',
    '--field-shadow',
    '--radius',
    '--field-radius',
    '--font-sans',
    '--font-heading',
    '--font-mono',
  ]),
];

/** Fonts a theme names have to exist inside the frame too. They load on use. */
function shareFonts(frame: Document) {
  const rules: string[] = [];
  const visit = (list: CSSRuleList, base: string) => {
    for (const rule of list) {
      if (rule instanceof CSSFontFaceRule)
        rules.push(
          rule.cssText.replace(
            /url\("?([^")]+)"?\)/g,
            (_, address) => `url("${new URL(address, base)}")`
          )
        );
      else if (rule instanceof CSSLayerBlockRule) visit(rule.cssRules, base);
    }
  };
  for (const sheet of document.styleSheets)
    try {
      visit(sheet.cssRules, sheet.href ?? document.baseURI);
    } catch {
      // A sheet from another origin keeps its rules to itself.
    }
  const style = frame.createElement('style');
  style.textContent = rules.join('\n');
  frame.head.append(style);
}

/** Dresses the document in the frame like this page, now and on every change. */
export function followTheme(frame: Document): () => void {
  const root = document.documentElement;
  const target = frame.documentElement;
  const copy = () => {
    const dark = root.classList.contains('dark');
    const mode = dark ? 'dark' : 'light';
    const computed = getComputedStyle(root);
    target.classList.toggle('dark', dark);
    target.classList.toggle('light', !dark);
    target.dataset.theme = mode;
    for (const name of tokens)
      target.style.setProperty(name, computed.getPropertyValue(name));
  };
  shareFonts(frame);
  copy();
  const observer = new MutationObserver(copy);
  observer.observe(root, {
    attributeFilter: ['class', 'data-theme', 'style'],
  });
  return () => observer.disconnect();
}
