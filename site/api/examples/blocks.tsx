import {
  type AlignmentOption,
  alignmentLabels,
  applyBlockType,
  type BlockAlignment,
  type BlockFormat,
  type BlockType,
  type BlockTypeOption,
  blockAlignments,
  blockLabels,
  convertBlocks,
  copyBlocks,
  deleteBlocks,
  duplicateBlocks,
  Editor,
  type EditorBlock,
  editorBlocks,
  indentBlock,
  indentBlocks,
  insertBlockAfter,
  insertBlockAtSelection,
  insertHorizontalRule,
  insertTable,
  type MediaSource,
  moveBlocksBy,
  outdentBlock,
  paintBlocks,
  parseEmbed,
  readBlockText,
  readSelectedBlockKeys,
  setBlockAlignment,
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
  // #region applyBlockType
  applyBlockType(editor, 'h2');
  // #endregion
  // #region BlockType
  const types: BlockType[] = ['paragraph', 'h1', 'bullet', 'quote', 'code'];
  // #endregion
  // #region blockLabels
  show(blockLabels.h1); // Heading 1
  // #endregion
  return types;
}

// #region editorBlocks EditorBlock
const withoutImages: EditorBlock[] = editorBlocks.filter(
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
  const sides = blockAlignments.filter((side) => side !== 'justify');
  // #endregion
  // #region alignmentLabels
  show(sides.map((side: BlockAlignment) => alignmentLabels[side]));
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
  // #region readSelectedBlockKeys
  const keys = readSelectedBlockKeys(editor);
  // #endregion
  // #region convertBlocks
  convertBlocks(editor, keys, 'bullet');
  // #endregion
  // #region moveBlocksBy
  moveBlocksBy(editor, keys, 'up');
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
  // #region readBlockText
  show(readBlockText(editor, key));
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
  insertTable(editor, 4, 2);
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
