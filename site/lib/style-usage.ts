import { blockStyleGroups } from './block-style-groups.ts';
import { sampleImport, sampleProp } from './builder-code.ts';
import type { StyleId } from './component-styles.ts';
import { isPanelStyle } from './panel-styles.ts';

/** What a style file exports for the editor: a component, or a block style. */
export function styleExport(source: string): string | undefined {
  return [...source.matchAll(/^export (?:function|const) (\w+)/gm)]
    .map(([, name]) => name)
    .find((name) => !name.endsWith('Panel'));
}

/** The props that put a style into `Editor`. */
export function editorProps(id: StyleId, name: string): string | undefined {
  if (id.startsWith('selection-toolbar'))
    return `selectionToolbar={<${name} />}`;
  if (id.startsWith('slash-menu')) return `slashMenu={<${name} />}`;
  if (id === 'toolbar-island' || id === 'toolbar-swipe')
    return `toolbar={<${name} />}\n  toolbarPosition="bottom"`;
  if (id.startsWith('toolbar')) return `toolbar={<${name} />}`;
  if (id.startsWith('block-menu') || id.startsWith('color-'))
    return `selectionToolbar={
    <SelectionToolbar
      align="start"
      data-editor-overlay=""
      className="rounded-xl bg-overlay p-1 shadow-overlay"
    >
      <${name} />
    </SelectionToolbar>
  }`;
  if (id.startsWith('find-')) return `findPanel={<${name} />}`;
  if (id.startsWith('comment-')) return 'comments';
  if (isPanelStyle(id) && id.startsWith('image-'))
    return `imageToolbar={<${name} />}`;
  if (id.startsWith('upload-')) return 'uploadImage={uploadImage}';
  const group = blockStyleGroups.find(({ styles }) =>
    styles.some((style) => style === id)
  );
  if (group) return `blockStyles={{ ${group.block}: [${name}] }}`;
  return undefined;
}

/** What to write after installing a style. The path matches the install command. */
export function styleUsage(id: StyleId, source: string): string | undefined {
  const name = styleExport(source);
  if (!name) return undefined;
  const isChild = isPanelStyle(id) && !/^(find|color|image)-/.test(id);
  const props = [
    'aria-label="Note"',
    editorProps(id, name),
    // Without it a pasted link stays a link.
    id.startsWith('embed-') ? 'embeds' : undefined,
  ].filter((prop) => prop !== undefined);
  if (props.length === 1 && !isChild) return undefined;
  const parts = props.some((prop) => prop.includes('<SelectionToolbar'))
    ? 'Editor, SelectionToolbar'
    : 'Editor';
  return `import { ${parts} } from 'heroui-editor';
import { ${name} } from '@/components/editor/${id}';
${id.startsWith('upload-') ? "import { uploadImage } from './upload-image';\n" : ''}
<Editor
  ${props.join('\n  ')}
${isChild ? `>\n  <${name} />\n</Editor>` : '/>'}`;
}

/** The whole file for a new project, from what `styleUsage` says to write. */
export function appCode(usage: string): string {
  const start = usage.indexOf('\n\n<') + 2;
  const editor = usage
    .slice(start)
    .replace('<Editor', `<Editor\n  className="h-96"\n  ${sampleProp}`);
  const [first, ...rest] = usage.slice(0, start).trimEnd().split('\n\n');
  return [
    [first, sampleImport].join('\n'),
    ...rest,
    `export default function App() {
  return (
${editor.replace(/^(?=.)/gm, '    ')}
  );
}
`,
  ].join('\n\n');
}
