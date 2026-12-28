import type { CSSOptions } from 'vite';

// A public install can resolve a different PostCSS version at the root.
// Use the plugin type from the Vite instance that runs this stylesheet pass.
type InlinePostCSS = Exclude<CSSOptions['postcss'], string | undefined>;
type Plugin = Extract<
  NonNullable<InlinePostCSS['plugins']>[number],
  { postcssPlugin: string }
>;

// Only process the compiled HeroUI entries. Nested selectors already inherit
// the boundary of the outer rule. Keyframes have no selector to qualify.
const hero = ':where(html:not([data-library="shadcn"]))';
export const presentationCss: Plugin = {
  postcssPlugin: 'scope-hero-presentation',
  OnceExit(root, { result }) {
    const file = result.opts.from?.replaceAll('\\', '/') ?? '';
    if (!file.includes('/site/heroui/components/') && !file.endsWith('/site/ui/hero.css')) return;
    root.walkAtRules('layer', rule => {
      if (rule.params === 'components') rule.params = 'controls';
    });
    root.walkRules(rule => {
      for (let parent = rule.parent; parent; parent = parent.type === 'root' ? undefined : parent.parent) {
        if (parent.type === 'rule' || (parent.type === 'atrule' && parent.name.endsWith('keyframes'))) return;
      }
      rule.selectors = rule.selectors.map(selector => {
        if (selector.startsWith(':root') || selector.startsWith('html') || selector.startsWith('::view-transition')) {
          return selector.replace(/^(html|:root)?/, '$1:where(:not([data-library="shadcn"]))');
        }
        if (/^(?:\.dark|\.light|\[data-theme)/.test(selector)) {
          return hero + selector + ', ' + hero + ' ' + selector;
        }
        return hero + ' ' + selector;
      });
    });
  },
};
