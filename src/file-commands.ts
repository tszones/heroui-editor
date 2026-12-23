import {
  type BaseSelection,
  createCommand,
  type LexicalCommand,
  type LexicalEditor,
} from 'lexical';
import { createContext } from 'react';
import { isBlockAllowed } from './block-access.ts';
import { FileNode } from './file-node.tsx';
import { lateIcon } from './late-icon.tsx';
import { VideoNode } from './video-node.tsx';

export type FileKind = 'video' | 'file';

/** True once the upload code is there, so a menu item never does nothing. */
export const FilePickerContext = createContext(false);

/** Opens the system file picker. Handled while `uploadFile` is set. */
export const PICK_FILES_COMMAND: LexicalCommand<{
  kind: FileKind;
  selection: BaseSelection | null;
}> = createCommand('PICK_FILES_COMMAND');

export function pickFiles(
  editor: LexicalEditor,
  kind: FileKind,
  selection: BaseSelection | null
) {
  editor.dispatchCommand(PICK_FILES_COMMAND, { kind, selection });
}

export const fileItems = [
  { id: 'video', label: 'Video', icon: lateIcon('Film') },
  { id: 'file', label: 'File', icon: lateIcon('FileUp') },
] as const;

/** A host may register a node of its own under one of these names. */
export function hasFileNode(
  editor: LexicalEditor,
  node: typeof VideoNode | typeof FileNode
) {
  return editor._nodes.get(node.getType())?.klass === node;
}

/** The node is there and `blocks` lets people add one. */
export function acceptsFiles(editor: LexicalEditor, kind: FileKind) {
  const node = kind === 'video' ? VideoNode : FileNode;
  return hasFileNode(editor, node) && isBlockAllowed(editor, kind);
}
