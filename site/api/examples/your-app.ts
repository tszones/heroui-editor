import type { LexicalEditor, NodeKey } from 'heroui-editor/runtime';

/** Stands for the reader's own code in the examples. Nothing runs it. */
declare const app: {
  editor: LexicalEditor;
  key: NodeKey;
  keys: NodeKey[];
  save: (value: unknown) => void;
  show: (value: unknown) => void;
};

export const { editor, key, keys, save, show } = app;
