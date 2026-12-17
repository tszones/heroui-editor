import { beforeEach, expect, test } from 'bun:test';
import type { ReactElement } from 'react';
import { en } from '../site/i18n/messages/en/index.ts';
import {
  exampleCatalog,
  exampleCategories,
} from '../site/lib/example-catalog.ts';

// Inspect the page's reconciliation boundary without a browser or Vite's glob loader.
// The hook shim lets real handlers update the next render. Stable element types
// and keys are the React contract that keeps each editor's local state alive.
const hooks = `
  const instances = new Map();
  let state, cursor;
  export function resetFilter() { instances.clear(); }
  export function renderWithHooks(id, render) {
    if (!instances.has(id)) instances.set(id, []);
    state = instances.get(id);
    cursor = 0;
    return render();
  }
  export function useMemo(factory) { return factory(); }
  export function useState(initial) {
    const values = state, index = cursor++;
    if (!(index in values)) values[index] = typeof initial === 'function' ? initial() : initial;
    return [values[index], (next) => {
      values[index] = typeof next === 'function' ? next(values[index]) : next;
    }];
  }
  export function useId() { return 'gallery-test'; }
`;
const built = await Bun.build({
  entrypoints: ['gallery-test-entry'],
  target: 'bun',
  external: ['react/jsx-runtime'],
  plugins: [
    {
      name: 'gallery-test-boundary',
      setup(build) {
        build.onResolve({ filter: /^gallery-test-entry$/ }, () => ({
          path: 'entry',
          namespace: 'gallery-test',
        }));
        build.onResolve({ filter: /^gallery-test-hooks$/ }, () => ({
          path: 'hooks',
          namespace: 'gallery-test',
        }));
        build.onResolve(
          {
            filter:
              /example-code\.tsx$|example-controls\.tsx$|^@heroui\/react$|^heroui-editor$/,
          },
          () => ({
            path: 'components',
            namespace: 'gallery-test',
          })
        );
        build.onResolve({ filter: /^wouter$/ }, () => ({
          path: 'wouter',
          namespace: 'gallery-test',
        }));
        build.onResolve({ filter: /i18n\/provider\.tsx$/ }, () => ({
          path: 'provider',
          namespace: 'gallery-test',
        }));
        build.onLoad(
          { filter: /.*/, namespace: 'gallery-test' },
          ({ path }) => ({
            contents:
              path === 'entry'
                ? `export { ExamplesPage } from ${JSON.stringify(import.meta.dir + '/../site/pages/examples.tsx')}; export { ExamplePreview } from ${JSON.stringify(import.meta.dir + '/../site/components/docs/example-preview.tsx')}; export { resetFilter, renderWithHooks } from 'gallery-test-hooks'; export { resetSearch } from 'wouter';`
                : path === 'hooks'
                  ? hooks
                  : path === 'provider'
                    ? `const t = ${JSON.stringify(en)};
 export function useI18n() { return { locale: 'en', t, path: '/' }; }
 export function useMessages() { return t; }
 export function formatMessage(template, values) { return template.replace(/\\{(\\w+)\\}/g, (match, key) => key in values ? String(values[key]) : match); }
 export function SiteI18nProvider({ children }) { return children; }`
                    : path === 'wouter'
                      ? `let params = new URLSearchParams();
 export function resetSearch() { params = new URLSearchParams(); }
 export function useSearchParams() { return [params, (init) => { params = typeof init === 'function' ? init(new URLSearchParams(params)) : new URLSearchParams(init); }]; }
 export function Link({ children }) { return children; }`
                      : `export function Button() {} export function Modal() {} export function ExampleCode() {} export function ExampleActions() {} export function ExampleControls() {} export function EditorLabelProvider({children}) { return children; }
 export function SearchField() {} SearchField.Group = function() {}; SearchField.SearchIcon = function() {}; SearchField.Input = function() {}; SearchField.ClearButton = function() {};`,
            loader: 'js',
          })
        );
        build.onLoad(
          { filter: /(?:pages\/examples|docs\/example-preview)\.tsx$/ },
          async ({ path }) => {
            let contents = (await Bun.file(path).text()).replace(
              "from 'react'",
              "from 'gallery-test-hooks'"
            );
            if (path.endsWith('example-preview.tsx')) {
              const start = contents.indexOf(
                'const examples = import.meta.glob'
              );
              const end = contents.indexOf('function getExample');
              contents =
                contents.slice(0, start) +
                `
            function Demo() {}
            const examples = new Proxy({}, { get: () => ({ default: Demo }) });
            const sources = new Proxy({}, { get: () => ({}) });
          ` +
                contents.slice(end);
            }
            return { contents, loader: 'tsx' };
          }
        );
      },
    },
  ],
});
if (!built.success)
  throw new AggregateError(built.logs, 'Gallery test build failed');
const page = (await import(
  'data:text/javascript;base64,' +
    Buffer.from(await built.outputs[0].text()).toString('base64')
)) as {
  ExamplesPage: () => ReactElement;
  ExamplePreview: (props: {
    example: string;
    hidden?: boolean;
  }) => ReactElement;
  renderWithHooks: <T>(id: string, render: () => T) => T;
  resetFilter: () => void;
  resetSearch: () => void;
};

type Element = ReactElement<{
  children?: Element | Element[];
  example?: string;
  hidden?: boolean;
  onPress?: () => void;
  onReset?: () => void;
  'aria-pressed'?: boolean;
}>;

function descendants(element: Element): Element[] {
  const children = [element.props.children]
    .flat()
    .filter((child): child is Element =>
      Boolean(child && typeof child === 'object' && 'props' in child)
    );
  return [element, ...children.flatMap(descendants)];
}

function render() {
  return descendants(
    page.renderWithHooks('page', page.ExamplesPage) as Element
  );
}

function previews(elements = render()) {
  return elements.filter((element) => element.props.example);
}

function select(filter: string) {
  const button = render().find((element) => {
    const children = element.props.children;
    return (
      element.props.onPress &&
      Array.isArray(children) &&
      (children[0] as unknown) === filter
    );
  });
  expect(button).toBeDefined();
  button?.props.onPress?.();
}

beforeEach(() => {
  page.resetFilter();
  page.resetSearch();
});

for (const sequence of [
  ['Writing', 'Formatting', 'All'],
  ['Formatting', 'All'],
]) {
  test(`editors retain their reconciliation identity through ${sequence.join(' → ')}`, () => {
    const original = previews();
    expect(original).toHaveLength(exampleCatalog.length);
    for (const filter of sequence) {
      select(filter);
      const current = previews();
      // Removing a preview, changing its key, or swapping its component discards
      // its draft and undo history, even if it is recreated with the same props.
      expect(current.map(({ key }) => key)).toEqual(
        original.map(({ key }) => key)
      );
      current.forEach((element, index) => {
        expect(element.type).toBe(original[index].type);
        expect(element.props.example).toBe(original[index].props.example);
        expect(element.props.hidden).toBe(
          filter !== 'All' && exampleCatalog[index].category !== filter
        );
      });
    }
  });
}

test('only Reset changes the corresponding demo mount key', () => {
  function frame(example: string, hidden = false) {
    return page.renderWithHooks(example, () =>
      page.ExamplePreview({ example, hidden })
    ) as Element;
  }
  function stage(element: Element) {
    const result = descendants(element).find(({ props }) => props.onReset);
    if (!result) throw new Error('Missing example stage');
    return result;
  }
  const first = frame('basic-editor');
  const second = frame('seeded-editor');
  const firstKey = (stage(first).props.children as Element).key;
  const secondKey = (stage(second).props.children as Element).key;
  const hidden = frame('basic-editor', true);
  expect(hidden.props.hidden).toBe(true);
  expect((stage(hidden).props.children as Element).key).toBe(firstKey);
  stage(frame('basic-editor')).props.onReset?.();
  expect((stage(frame('basic-editor')).props.children as Element).key).not.toBe(
    firstKey
  );
  expect((stage(frame('seeded-editor')).props.children as Element).key).toBe(
    secondKey
  );
  expect(frame('basic-editor').props.hidden).toBe(false);
});

test('each category hides other cards and keeps the selected button pressed', () => {
  for (const filter of exampleCategories) {
    select(filter);
    const elements = render();
    expect(
      previews(elements)
        .filter(({ props }) => !props.hidden)
        .map(({ props }) => props.example)
    ).toEqual(
      exampleCatalog
        .filter((entry) => entry.category === filter)
        .map(({ id }) => id)
    );
    const pressed = elements.filter((element) => element.props['aria-pressed']);
    expect(pressed).toHaveLength(1);
    expect(pressed[0].props.children as unknown).toEqual([
      filter,
      ' ',
      exampleCatalog.filter((entry) => entry.category === filter).length,
    ]);
  }
});
