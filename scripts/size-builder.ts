import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { builderBlockIds } from '../site/lib/builder-blocks.ts';
import type { SizePart, SizeParts } from '../site/lib/builder-size.ts';
import { builderStyleIds } from '../site/lib/builder-styles.ts';
import { editorLanguageIds } from '../site/lib/editor-language-names.ts';
import { type FirstDownload, firstDownloads } from './first-download.ts';
import { runBun } from './run-bun.ts';

const source = fileURLToPath(new URL('../src/', import.meta.url)).replaceAll(
  '\\',
  '/'
);
const shown = new URL('../site/lib/builder-sizes.json', import.meta.url);

const render = (imports: string, element: string) => `
import { createRoot } from 'react-dom/client';
import { createElement } from 'react';
${imports}
createRoot(document.body).render(${element});`;

const blockEditor = (blocks: readonly string[]) =>
  render(
    `import { ${['BlockEditor', ...blocks].join(', ')} } from '${source}block-editor-entry.ts';`,
    `createElement(BlockEditor, { blocks: [${blocks.join(', ')}] })`
  );

const chat = (blocks: readonly string[]) =>
  render(
    `import { ${['BlockEditor', 'useComposer', 'useEditorMessages', ...blocks].join(', ')} } from '${source}block-editor-entry.ts';
function Send() {
  const { composer } = useEditorMessages();
  return composer.send + useComposer({ onSend: console.log }).canSend;
}`,
    `createElement(BlockEditor, { blocks: [${blocks.join(', ')}], toolbar: false }, createElement(Send))`
  );

const editor = (...panels: string[]) =>
  render(
    `import { ${['Editor', ...panels].join(', ')} } from '${source}index.ts';`,
    `[${['Editor', ...panels].map((name) => `createElement(${name})`).join(', ')}]`
  );

const language = (id: string) =>
  `import * as all from '${source}locales/${id.toLowerCase()}.ts';\nconsole.log(all);`;

const registry = fileURLToPath(
  new URL('../site/registry/', import.meta.url)
).replaceAll('\\', '/');

const style = (id: string, name = 'all') =>
  `import * as ${name} from '${registry}${id}.tsx';\nconsole.log(${name});`;

/** `kind/choice`. The one without a choice is what every choice comes on top of. */
const alone: Record<string, string> = {
  blocks: blockEditor([]),
  ...Object.fromEntries(
    builderBlockIds.map((id) => [`blocks/${id}`, blockEditor([id])])
  ),
  'blocks/chat': chat([]),
  full: editor(),
  'full/comments': editor('CommentsPanel'),
  'full/suggestionsPanel': editor('SuggestionsPanel'),
};

/**
 * What is packed together. Files that share nothing with the rest, or are
 * small beside it, can be; they would take many minutes one by one.
 */
const builderRuns: Record<string, Record<string, string>> = {
  // Every choice at once.
  'blocks*': { 'blocks*': chat(builderBlockIds) },
  'full*': {
    'full*': [
      editor('CommentsPanel', 'SuggestionsPanel'),
      ...builderStyleIds.map((id, index) => style(id, `style${index}`)),
    ].join('\n'),
  },
  ...Object.fromEntries(
    Object.entries(alone).map(([name, code]) => [name, { [name]: code }])
  ),
  styles: Object.fromEntries(
    builderStyleIds.map((id) => [`full/${id}`, style(id)])
  ),
  languages: Object.fromEntries(
    editorLanguageIds
      .filter((id) => id !== 'en')
      .map((id) => [`languages/${id}`, language(id)])
  ),
};

const kilobytes = (bytes: number) => Math.round(bytes / 10.24) / 100;

const sum = (sizes: Iterable<number>) => [...sizes].reduce((a, b) => a + b, 0);

/**
 * Code two choices share is counted once: every part names the choices that
 * need it. A file has no gzip size of its own; it gets its part of what all
 * choices together add, because small downloads compress worse.
 */
function partsOf(
  kind: string,
  builds: Record<string, FirstDownload>
): SizeParts {
  const base = builds[kind] ?? { bytes: 0, modules: {} };
  const files = new Map<string, { bytes: number; for: string[] }>();
  const more = ({ modules }: FirstDownload) =>
    Object.entries(modules)
      .map(([file, size]) => [file, size - (base.modules[file] ?? 0)] as const)
      // The entry itself is ours, not the visitor's.
      .filter(([file, size]) => size > 0 && !file.startsWith('\0'));
  for (const [name, build] of Object.entries(builds)) {
    if (!name.startsWith(`${kind}/`)) continue;
    const whole = builds[`${kind}*`] ?? build;
    const added = new Map(more(whole));
    const rate = (whole.bytes - base.bytes) / sum(added.values());
    for (const [file] of more(build)) {
      const entry = files.get(file) ?? {
        bytes: (added.get(file) ?? 0) * rate,
        for: [],
      };
      entry.for.push(name.slice(kind.length + 1));
      files.set(file, entry);
    }
  }
  const parts = new Map<string, SizePart>();
  for (const { bytes, for: ids } of files.values()) {
    const part = parts.get(ids.join()) ?? { kilobytes: 0, for: ids };
    part.kilobytes += bytes;
    parts.set(ids.join(), part);
  }
  return {
    base: kilobytes(base.bytes),
    measured: Object.keys(builds)
      .filter((name) => name.startsWith(`${kind}/`))
      .map((name) => name.slice(kind.length + 1))
      .sort(),
    parts: [...parts.values()]
      .map((part) => ({ ...part, kilobytes: kilobytes(part.kilobytes) }))
      .filter((part) => part.kilobytes >= 0.05),
  };
}

/** What the Playground adds up for the editor somebody puts together there. */
function writeBuilderSizes(builds: Record<string, FirstDownload>): void {
  const sizes = {
    blocks: partsOf('blocks', builds),
    full: partsOf('full', builds),
    languages: partsOf('languages', builds),
  };
  writeFileSync(shown, `${JSON.stringify(sizes, null, 2)}\n`);
}

/** A file somebody pasted into a project, shown by itself. */
const pastedFile = (file: string) => ({
  pasted: `
import { createRoot } from 'react-dom/client';
import { createElement } from 'react';
import App from ${JSON.stringify(file)};
createRoot(document.body).render(createElement(App));`,
});

const marker = '\nbuilds:';

/** Runs in a process of its own, for `measureBuilder` and the test. */
export async function printChoices(
  name: string,
  isFile: boolean | undefined,
  shared: RegExp
) {
  const codes = isFile ? pastedFile(name) : builderRuns[name];
  const builds = await firstDownloads(codes, shared);
  // The caller exits next, which would cut off a long line still on its way.
  await new Promise<void>((done) => {
    process.stdout.write(marker + JSON.stringify(builds), () => done());
  });
}

/** The choices of the Playground, for a project that already has HeroUI. */
export async function measureBuilder(root: string, script: string) {
  const builds: Record<string, FirstDownload> = {};
  // One at a time: other work needs the memory.
  for (const name of Object.keys(builderRuns)) {
    const output = await runBun(root, '--smol', script, name, '--choice');
    const line = output.slice(output.indexOf(marker) + marker.length);
    Object.assign(builds, JSON.parse(line.split('\n')[0]));
  }
  writeBuilderSizes(builds);
}
