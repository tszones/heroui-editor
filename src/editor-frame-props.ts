import type { ReactNode } from 'react';
import type { EditorProps } from './editor-config.ts';

export type EditorFrameProps = Pick<
  EditorProps,
  | 'blockSelection'
  | 'canvas'
  | 'className'
  | 'contentClassName'
  | 'children'
  | 'contextMenu'
  | 'fullscreen'
  | 'headingLevels'
  | 'headingLinks'
  | 'imageToolbar'
  | 'maxLength'
  | 'textPatterns'
  | 'mentions'
  | 'completions'
  | 'suggestionMenus'
  | 'comments'
  | 'commentAuthor'
  | 'findPanel'
  | 'tableHoverActions'
  | 'codeBlockWrap'
  | 'toolbarPosition'
  | 'variants'
> & {
  ariaLabel: string;
  blockHandle: boolean;
  selectionToolbar: NonNullable<EditorProps['selectionToolbar']>;
  loadError: string | null;
  placeholder: ReactNode;
  readOnly: boolean;
  slashMenu: NonNullable<EditorProps['slashMenu']>;
  statusBar: boolean;
  toolbar: NonNullable<EditorProps['toolbar']>;
};
