/** Every name of 0.8 that 0.9 calls something else. The one list all steps read. */

/** The version that drops the old names. Also in `src/deprecation.ts`. */
export const removedIn = '1.0';

type Names = Readonly<Record<string, string>>;

/** Functions and components. The old name still works and names the new one. */
export const callables: Names = {
  readCommentThreads: 'getCommentThreads',
  readBlockSelection: 'getBlockSelection',
  readSelectedBlockKeys: 'getSelectedBlockKeys',
  readBlockText: 'getBlockText',
  readCodeSource: 'getCodeSource',
  $readPendingSuggestions: '$getPendingSuggestions',
  applyBlockType: 'setBlockType',
  applyTextStyle: 'setTextStyle',
  applyLink: 'setLink',
  setBlockOption: 'setBlockSwitch',
  moveBlocksBy: 'moveBlocks',
  FloatingToolbar: 'EditorSelectionToolbar',
  FindReplace: 'EditorFindPanel',
  SlashMenu: 'EditorSlashMenu',
  DiffReviewPanel: 'SuggestionsPanel',
  acceptAll: 'acceptAllSuggestions',
  rejectAll: 'rejectAllSuggestions',
  SlashMenuPopover: 'TriggerMenuPopover',
  SlashMenuList: 'TriggerMenuList',
  SlashMenuOption: 'TriggerMenuOption',
  SlashMenuSection: 'TriggerMenuSection',
};

/** Lists and other plain values. */
export const values: Names = {
  editorBlocks: 'blockIds',
  floatingToolbarEditorVariants: 'selectionToolbarEditorVariants',
};

export const types: Names = {
  EditorCommand: 'CommandMenuItem',
  BlockOption: 'BlockSwitch',
  EditorBlock: 'BlockId',
  DiffBlockType: 'SuggestedBlockType',
  DiffEdit: 'SuggestedEdit',
  FloatingToolbarEditorVariant: 'SelectionToolbarEditorVariant',
};

/** Not exported, or a key of an object: replaced, without an old name to keep. */
export const internal: Names = {
  floatingToolbar: 'selectionToolbar',
  floatingToolbarVariant: 'selectionToolbarVariant',
  floatingToolbarVariantOptions: 'selectionToolbarVariantOptions',
  PlaygroundFloatingToolbarVariant: 'PlaygroundSelectionToolbarVariant',
  SlashMenuPopoverProps: 'TriggerMenuPopoverProps',
  SlashMenuOptionProps: 'TriggerMenuOptionProps',
  SlashMenuSectionProps: 'TriggerMenuSectionProps',
};

/**
 * Names that are also something else: `SlashMenu` is a docs page, `acceptAll` a
 * label. They change only in files that import or declare them.
 */
export const ambiguous: ReadonlySet<string> = new Set([
  'SlashMenu',
  'FloatingToolbar',
  'acceptAll',
  'rejectAll',
]);

const editorProps: Names = {
  ariaLabel: 'aria-label',
  initialState: 'defaultValue',
  floatingToolbar: 'selectionToolbar',
};

/** `Pick<EditorProps, …>` and `EditorProps['…']` follow the props too. */
export const propTypes: Readonly<Record<string, Names>> = {
  EditorProps: editorProps,
  BlockEditorProps: editorProps,
};

export interface ElementRename {
  to?: string;
  props?: Names;
  /** Values of a prop, under its new name. */
  values?: Readonly<Record<string, Names>>;
}

const commands: Names = {
  strike: 'strikethrough',
  'heading-1': 'h1',
  'heading-2': 'h2',
  'heading-3': 'h3',
  'heading-4': 'h4',
  'heading-5': 'h5',
  'heading-6': 'h6',
  blockquote: 'quote',
  bulletList: 'bullet',
  orderedList: 'number',
  checkList: 'check',
};

export const elements: Readonly<Record<string, ElementRename>> = {
  Editor: { props: editorProps },
  BlockEditor: { props: editorProps },
  BasicEditor: { props: editorProps },
  // The site's stage: it hands these on to `Editor`.
  Piece: { props: editorProps },
  EditorToggleButton: { to: 'EditorButton', values: { command: commands } },
  EditorActionButton: {
    to: 'EditorButton',
    props: { action: 'command', onAction: 'onPress' },
  },
  EditorCommandButton: {
    to: 'EditorButton',
    props: { onCommand: 'onPress' },
  },
  CommentsPanel: { props: { labels: 'messages' } },
  SuggestionsPanel: { props: { labels: 'messages' } },
};

/**
 * No single word replaces these; the upgrade page shows how. A run lists where
 * they are left.
 */
export const byHand: Names = {
  onChangeDetails: 'the second argument of `onChange`',
  proposeDiff: '`proposeEdits(editor, edits, { idPrefix })`',
  moveBlock: '`dropBlocks(editor, [key], { target, side })`',
  moveBlockBy: '`moveBlocks(editor, [key], direction)`',
  suggestionMenus: '`extensions` with `defineTrigger`',
  SuggestionMenus: '`TriggerMenus` with `defineTrigger`',
};
