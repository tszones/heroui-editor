import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { styleIds } from '../site/lib/component-styles.ts';
import { styleUsage } from '../site/lib/style-usage.ts';

const source = (id: string) =>
  readFileSync(
    fileURLToPath(new URL(`../site/registry/${id}.tsx`, import.meta.url)),
    'utf8'
  );

test('every style comes with an example that uses its own component', () => {
  for (const id of styleIds) {
    const usage = styleUsage(id, source(id));
    const name = usage?.match(/import \{ (\w+) \} from '@\/components/)?.[1];
    expect(name, id).toBeString();
    expect(source(id)).toMatch(
      new RegExp(`^export (function ${name}\\(|const ${name}:)`, 'm')
    );
    expect(usage, id).toMatch(
      new RegExp(`<${name} />|blockStyles=\\{\\{ \\w+: \\[${name}\\]`)
    );
  }
});

test('bars made for the bottom edge are placed there', () => {
  expect(styleUsage('toolbar-swipe', source('toolbar-swipe'))).toContain(
    'toolbarPosition="bottom"'
  );
  expect(styleUsage('toolbar-full', source('toolbar-full'))).not.toContain(
    'toolbarPosition'
  );
});

test('block menus open at the selected words, as on the page', () => {
  expect(styleUsage('block-menu-list', source('block-menu-list'))).toContain(
    'align="start"'
  );
});

test('panels go where the editor takes them', () => {
  const usage = (id: Parameters<typeof styleUsage>[0]) =>
    styleUsage(id, source(id));
  expect(usage('find-sidebar')).toContain('findPanel={<FindSidebar />}');
  expect(usage('comment-margin')).toContain(
    `  className="h-[40rem]"
  comments
>
  <CommentMargin />
</Editor>`
  );
  expect(usage('image-bar')).toContain('imageToolbar={<ImageBar />}');
  expect(usage('upload-list')).toContain(
    `import { uploadImage } from './upload-image';`
  );
  expect(usage('table-grid')).toContain('blockStyles={{ table: [gridTable] }}');
});

test('styles for embeds turn embeds on', () => {
  for (const id of ['embed-card', 'embed-row', 'embed-button'] as const)
    expect(styleUsage(id, source(id)), id).toContain('  embeds\n');
});

test('bars above the text stay while it scrolls', () => {
  for (const id of ['find-bar', 'find-dock', 'outline-bar'] as const)
    expect(styleUsage(id, source(id)), id).toContain('className="h-[40rem]"');
});
