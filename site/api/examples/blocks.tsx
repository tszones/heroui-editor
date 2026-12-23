import {
  type AlignmentOption,
  type BlockAlignment,
  type BlockFormat,
  type BlockId,
  type BlockType,
  type BlockTypeOption,
  blockAlignments,
  blockIds,
  convertBlocks,
  copyBlocks,
  deleteBlocks,
  duplicateBlocks,
  Editor,
  type FormatId,
  formatIds,
  getBlockText,
  getSelectedBlockKeys,
  indentBlock,
  indentBlocks,
  insertBlockAfter,
  insertBlockAtSelection,
  insertHorizontalRule,
  insertTable,
  type MediaSource,
  markdownOnly,
  moveBlocks,
  outdentBlock,
  paintBlocks,
  parseEmbed,
  setBlockAlignment,
  setBlockType,
  useAlignment,
  useBlockTypes,
} from 'heroui-editor';
import {
  $selectedCell,
  editTable,
  maxColumns,
  maxRows,
  tableActions,
} from 'heroui-editor/table';
import { editor, key, keys, show } from './your-app.ts';

export function typeOfBlocks() {
  // #region setBlockType
  setBlockType(editor, 'h2');
  // #endregion
  // #region BlockType
  const types: BlockType[] = ['paragraph', 'h1', 'bullet', 'quote', 'code'];
  // #endregion
  return types;
}

// #region formatIds FormatId
const withoutColors: FormatId[] = formatIds.filter(
  (id) => id !== 'color' && id !== 'backgroundColor'
);
export const calmEditor = <Editor formats={withoutColors} />;
// #endregion

// #region markdownOnly
export const markdownEditor = <Editor {...markdownOnly} />;
// #endregion

// #region blockIds BlockId
const withoutImages: BlockId[] = blockIds.filter(
  (id) => id !== 'image' && id !== 'embed'
);
export const textEditor = <Editor blocks={withoutImages} />;
// #endregion

// #region useBlockTypes BlockTypes BlockTypeGroup
export function TypeMenu() {
  const { options, current, apply } = useBlockTypes();
  return options.map(({ id, label }) => (
    <button
      key={id}
      type="button"
      aria-pressed={id === current.id}
      onClick={() => apply(id)}
    >
      {label}
    </button>
  ));
}
// #endregion

// #region BlockTypeOption
export function TypeRow({ icon: Icon, label, hint }: BlockTypeOption) {
  return (
    <span className="flex gap-2">
      <Icon /> {label} <kbd>{hint}</kbd>
    </span>
  );
}
// #endregion

export function alignment(options: AlignmentOption[]) {
  // #region setBlockAlignment
  setBlockAlignment(editor, 'center');
  // #endregion
  // #region indentBlock
  indentBlock(editor);
  // #endregion
  // #region outdentBlock
  outdentBlock(editor);
  // #endregion
  // #region blockAlignments BlockAlignment
  show(blockAlignments.filter((side: BlockAlignment) => side !== 'justify'));
  // #endregion
  // #region BlockFormat
  const format: BlockFormat = { alignment: 'center', indent: 1 };
  // #endregion
  return { format, options };
}

// #region useAlignment AlignmentOption
export function AlignmentButtons() {
  const { options, apply } = useAlignment();
  return options.map(({ value, label, icon: Icon, isActive }) => (
    <button
      key={value}
      type="button"
      aria-label={label}
      aria-pressed={isActive}
      onClick={() => apply(value)}
    >
      <Icon />
    </button>
  ));
}
// #endregion

export function changeBlocks() {
  // #region getSelectedBlockKeys
  const keys = getSelectedBlockKeys(editor);
  // #endregion
  // #region convertBlocks
  convertBlocks(editor, keys, 'bullet');
  // #endregion
  // #region moveBlocks
  moveBlocks(editor, keys, 'up');
  // #endregion
  // #region indentBlocks
  indentBlocks(editor, keys, 'in');
  // #endregion
  // #region duplicateBlocks
  duplicateBlocks(editor, keys);
  // #endregion
  // #region copyBlocks
  copyBlocks(editor, keys);
  // #endregion
  // #region paintBlocks
  paintBlocks(editor, keys, { color: 'var(--accent)' });
  // #endregion
  // #region deleteBlocks
  deleteBlocks(editor, keys);
  // #endregion
  // #region getBlockText
  show(getBlockText(editor, key));
  // #endregion
}

export function insert() {
  // #region insertBlockAtSelection
  insertBlockAtSelection(editor, 'code');
  // #endregion
  // #region insertBlockAfter
  insertBlockAfter(editor, key, 'paragraph');
  // #endregion
  // #region insertHorizontalRule
  insertHorizontalRule(editor);
  // #endregion
  // #region insertTable
  insertTable(editor, { rows: 4, columns: 2 });
  // #endregion
  // #region parseEmbed MediaSource
  const video: MediaSource | null = parseEmbed('https://youtu.be/jNQXAC9IVRw');
  show(video?.provider); // YouTube
  // #endregion
}

export function table(rows: number, columns: number) {
  // #region $selectedCell
  const cell = editor.read(() => $selectedCell()?.getKey());
  // #endregion
  // #region editTable TableAction
  if (cell) editTable(editor, cell, 'below');
  // #endregion
  // #region tableActions
  show(tableActions.below); // Insert row below
  // #endregion
  // #region maxRows maxColumns
  insertTable(editor, Math.min(rows, maxRows), Math.min(columns, maxColumns));
  // #endregion
}
