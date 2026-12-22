/** Calls of 0.8 that changed more than their name. */
import type { LexicalEditor, NodeKey } from 'lexical';
import type { MoveDirection } from './block-edit.ts';
import { dropBlocks, moveBlocks } from './block-exports.ts';
import { renamed } from './deprecation.ts';
import { proposeEdits } from './suggestion-propose.ts';
import type {
  SuggestedBlockType,
  SuggestedEdit,
  SuggestionScope,
  SuggestionSummary,
} from './suggestion-types.ts';

/** @deprecated Use `moveBlocks(editor, [key], direction)`. */
export const moveBlockBy = /* @__PURE__ */ renamed(
  'moveBlockBy(editor, key, direction)',
  'moveBlocks(editor, [key], direction)',
  (editor: LexicalEditor, key: NodeKey, direction: MoveDirection): void =>
    moveBlocks(editor, [key], direction)
);
/** @deprecated Use the sides of `DropPlace`. */
export type DropEdge = 'before' | 'after';
/** @deprecated Use `dropBlocks(editor, [key], { target, side })`. */
export const moveBlock = /* @__PURE__ */ renamed(
  'moveBlock(editor, key, target, side)',
  'dropBlocks(editor, [key], { target, side })',
  (
    editor: LexicalEditor,
    key: NodeKey,
    target: NodeKey,
    side: DropEdge
  ): void => {
    if (key !== target) dropBlocks(editor, [key], { target, side });
  }
);

/** @deprecated Use `SuggestedEdit`. */
export interface TextDiffInput {
  oldText: string;
  newText: string;
  scope?: SuggestionScope;
  blockType?: SuggestedBlockType;
  id?: string;
}
/** @deprecated Use `SuggestedEdit`. */
export interface EditsDiffInput {
  edits: SuggestedEdit[];
  idPrefix?: string;
}
/** @deprecated Use `SuggestedEdit`. */
export type DiffInput = TextDiffInput | EditsDiffInput;

function editOf(input: TextDiffInput): SuggestedEdit {
  const { id, oldText: targetText, newText: text, blockType } = input;
  if (input.scope === 'block')
    return text === ''
      ? { type: 'deleteBlock', id, targetText }
      : { type: 'replaceBlock', id, targetText, text, blockType };
  return text === ''
    ? { type: 'delete', id, targetText }
    : { type: 'replace', id, targetText, text };
}

/** @deprecated Use `proposeEdits(editor, [{ type: 'replace', targetText, text }])`. */
export const proposeDiff = /* @__PURE__ */ renamed(
  'proposeDiff(editor, { oldText, newText })',
  "proposeEdits(editor, [{ type: 'replace', targetText, text }])",
  (editor: LexicalEditor, input: DiffInput): SuggestionSummary[] =>
    'edits' in input
      ? proposeEdits(editor, input.edits, { idPrefix: input.idPrefix })
      : proposeEdits(editor, [editOf(input)])
);

export {
  /** @deprecated Use `selectBlocks` and `clearBlockSelection`. */
  MARK_BLOCKS_COMMAND,
} from './block-exports.ts';
// Parts of the editor itself that were never meant for apps.
export {
  /** @deprecated Use `useEditorMessages()`, which follows the language. */
  alignmentLabels,
} from './block-format.ts';
export {
  /** @deprecated Use `useEditorMessages()`, which follows the language. */
  blockLabels,
} from './blocks.ts';
export {
  /** @deprecated It only joins class names; use your own helper. */
  cn,
} from './cn.ts';
export {
  /** @deprecated Every group falls back to `default` without it. */
  defaultEditorVariants,
  /** @deprecated `Editor` does this with `variants`. */
  resolveEditorVariants,
} from './editor-config.ts';
export {
  /** @deprecated Give each editor its own `aria-label`. */
  EditorLabelProvider,
} from './editor-label.tsx';
export {
  /** @deprecated Import it from `heroui-editor/reader`. */
  headingAnchors,
} from './heading-anchors.ts';
export {
  /** @deprecated `registerSplitBlock` does this. */
  $splitLaneText,
} from './split-block.ts';
export {
  /** @deprecated `registerSplitBlock` does this. */
  $escapeLaneStart,
  /** @deprecated `registerSplitBlock` does this. */
  $moveBetweenLanes,
} from './split-block-keys.ts';
