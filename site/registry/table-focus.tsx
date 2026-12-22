'use client';

import {
  BlockStyleChoice,
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  setFocusColumn,
  useLocalizedText,
  useTableColumns,
} from 'heroui-editor';

const words = { column: { en: 'Highlighted column', 'zh-CN': '重点列' } };

function Controls({ editor, blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  const columns = useTableColumns(blockKey);
  const focused = columns.findIndex(({ isFocus }) => isFocus);
  return (
    <BlockStyleChoice
      label={text(words.column)}
      options={columns.map(({ label }, index) => ({
        id: String(index),
        label: label || String(index + 1),
      }))}
      value={String(focused)}
      onChange={(id) => setFocusColumn(editor, blockKey, Number(id))}
    />
  );
}

/** One column stands out as a raised strip. Pick which one in the panel. */
export const focusTable: BlockStyleOf<'table'> = {
  block: 'table',
  id: 'focus',
  label: { en: 'Focus', 'zh-CN': '重点列' },
  preview: (
    <BlockStylePreview>
      <path d="M2 6h24M2 15h24M2 24h24" strokeOpacity=".5" />
      <rect
        x="31"
        y="1"
        width="13"
        height="28"
        rx="3"
        fill="currentColor"
        fillOpacity=".5"
        stroke="none"
      />
    </BlockStylePreview>
  ),
  className: [
    'py-2 mask-none!',
    '[&_:is(td,th,[data-table-total])]:border-e-0',
    '[&_:is(td,th)]:border-separator/60 [&_th]:bg-transparent',
    '[&_tr:first-of-type>*]:font-medium [&_tr:first-of-type>*]:text-muted',
    // The column stays in view while the others scroll under it.
    '[&_[data-focus]]:sticky [&_[data-focus]]:start-0 [&_[data-focus]]:end-0 [&_[data-focus]]:z-1',
    '[&_[data-focus]]:border-x! [&_[data-focus]]:border-x-separator! [&_[data-focus]]:bg-surface!',
    '[&_[data-focus]]:px-5 [&_[data-focus]]:text-base [&_[data-focus]]:font-semibold [&_[data-focus]]:text-foreground!',
    '[&_tr:first-of-type>[data-focus]]:rounded-t-xl [&_tr:first-of-type>[data-focus]]:border-t',
    '[&_table:not(:has([data-table-total]))_tr:last-of-type>[data-focus]]:rounded-b-xl',
    '[&_[data-table-total][data-focus]]:rounded-b-xl [&_[data-table-total][data-focus]]:border-b',
  ].join(' '),
  Controls,
};
