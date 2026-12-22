import type { BlockList } from './block-list.ts';
import { type EditorJsBlock, wordsOf } from './editorjs-props.ts';
import { readHtml } from './html-inline.ts';
import type { ListEntry } from './list.ts';
import { paragraph } from './nodes.ts';
import { isRecord, type MigrationContext } from './types.ts';

const listStyles: Record<string, ListEntry['kind']> = {
  ordered: 'number',
  checklist: 'check',
};

/** Adds the items of a list, a nested list or a checklist to `out`. */
export function readEditorJsList(
  { type, data }: EditorJsBlock,
  at: string,
  out: BlockList,
  context: MigrationContext
) {
  const style = wordsOf(data.style);
  const isCheck = /^check/i.test(type);
  const kind = isCheck ? 'check' : (listStyles[style] ?? 'bullet');
  const meta = isRecord(data.meta) ? data.meta : {};
  if (meta.counterType && meta.counterType !== 'numeric')
    context.report.add(
      'block-format removed',
      { counterType: meta.counterType },
      at
    );
  const start = Math.trunc(Number(meta.start ?? data.start)) || 1;

  const read = (items: unknown, level: number, first: number, path: string) => {
    if (!Array.isArray(items)) return;
    items.forEach((item: unknown, index) => {
      const place = `${path}[${index}]`;
      const own = isRecord(item) ? item : { content: item };
      const ownMeta = isRecord(own.meta) ? own.meta : {};
      const entry: ListEntry = {
        kind,
        level,
        checked: (own.checked ?? ownMeta.checked) === true,
        start: kind === 'number' && index === 0 ? first : undefined,
        children: [],
      };
      out.item(entry);
      const runs = readHtml(wordsOf(own.content ?? own.text), place, context);
      for (const run of runs) {
        if ('block' in run) out.add(run.block);
        else if (out.lastItem === entry) entry.children.push(...run.inline);
        else out.add(paragraph(run.inline));
      }
      read(own.items, level + 1, 1, place + '.items');
    });
  };
  read(data.items, 0, start, at + '.data.items');
}
