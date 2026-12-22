import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isBlockStyleId, styledBlock } from '../site/lib/block-style-groups.ts';
import { type StyleId, styleIds } from '../site/lib/component-styles.ts';
import { isPanelStyle } from '../site/lib/panel-styles.ts';
import { registryCli, registryPath } from '../site/lib/registry-catalog.ts';
import { runBun } from './run-bun.ts';

/** What a style file exports for the editor, not its bare panel. */
function componentName(source: string, id: StyleId) {
  const exported = isBlockStyleId(id)
    ? /export const (\w+)/g
    : /export function (\w+)/g;
  const names = [...source.matchAll(exported)]
    .map(([, name]) => name)
    .filter((name) => !name.endsWith('Panel'));
  assert.equal(names.length, 1, id);
  return names[0];
}

function editorLine(id: StyleId, name: string) {
  const panel = isPanelStyle(id);
  if (panel && !/^(find|color)-/.test(id))
    return `<Editor comments aria-label="${id}"><${name} /></Editor>`;
  const slot = id.startsWith('find-')
    ? `findPanel={<${name} />}`
    : slotProps(id, name);
  return `<Editor aria-label="${id}" ${slot} />`;
}

function slotProps(id: StyleId, name: string) {
  if (isBlockStyleId(id))
    return `blockStyles={{ ${styledBlock(id)}: [${name}] }}`;
  if (id.startsWith('selection-toolbar'))
    return `selectionToolbar={<${name} />}`;
  if (id.startsWith('slash-menu')) return `slashMenu={<${name} />}`;
  if (id.startsWith('toolbar')) return `toolbar={<${name} />}`;
  return `selectionToolbar={<SelectionToolbar><${name} /></SelectionToolbar>}`;
}

/** Installs every style from the page and mounts each one in its own editor. */
export async function addStyles(host: string, origin: string) {
  const urls = styleIds.map((id) => origin + registryPath(id));
  await runBun(host, 'x', '--bun', registryCli, 'add', ...urls, '--yes');
  const directory = join(host, 'src/widgets/editor');
  const installed = readdirSync(directory);
  const parts = styleIds.map((id) => {
    assert.ok(installed.includes(id + '.tsx'), id);
    const source = readFileSync(join(directory, id + '.tsx'), 'utf8');
    // One file per style: nothing else to copy along.
    assert.doesNotMatch(source, /from ['"]\.{1,2}\//, id);
    const name = componentName(source, id);
    return {
      line: `import { ${name} } from './widgets/editor/${id}';`,
      editor: editorLine(id, name),
    };
  });
  writeFileSync(
    join(host, 'src/styles.tsx'),
    `import { Editor, SelectionToolbar } from 'heroui-editor';
${parts.map(({ line }) => line).join('\n')}
export function Styles() {
  return <>${parts.map(({ editor }) => editor).join('\n')}</>;
}
`
  );
}
