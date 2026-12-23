import type { ComponentType, ReactNode } from 'react';
import type { EditorExtension } from './define-command.ts';
import type { EditorMessages } from './editor-messages.tsx';
import type { EditorVariants } from './editor-variant-model.ts';
import type { PendingExportMode } from './export-projection.ts';
import type { ReaderInput, ReaderNode } from './reader-json.ts';

/** One piece of highlighted code. Pieces join back to the exact source. */
export interface CodeToken {
  text: string;
  /** Prism token type, e.g. `keyword`. */
  type?: string;
}

export interface ReaderFeatures {
  /** Colors code that was saved without colors. See `heroui-editor/reader/code`. */
  highlight?: (source: string, language: string) => CodeToken[] | null;
  /** Draws LaTeX, or null when invalid. See `heroui-editor/reader/math`. */
  math?: (latex: string, inline: boolean) => ReactNode;
  /** Draws Mermaid code blocks. See `heroui-editor/reader/mermaid`. */
  diagram?: ComponentType<ReaderDiagramProps>;
  /** Opens pictures large. See `heroui-editor/reader/lightbox`. */
  lightbox?: ComponentType<ReaderLightboxProps>;
}

/** Goes around every picture without a link. */
export interface ReaderLightboxProps {
  alt: string;
  labels: Pick<
    EditorMessages['image'],
    'enlarge' | 'previousImage' | 'nextImage' | 'closeImage'
  >;
  children: ReactNode;
}

export interface ReaderDiagramProps {
  source: string;
  label: string;
  errorLabel: string;
}

export interface ReaderBlockProps {
  /** The saved node, comments and suggestions already resolved. */
  node: ReaderNode;
  /** What the reader would have rendered. Wrap it, or ignore it. */
  original: ReactNode;
  children: ReactNode;
  /** Anchor of a heading; the same id `documentOutline` returns. */
  id?: string;
}

/** Same groups as the editor's `messages`, so one translation serves both. */
export type ReaderMessages = {
  code?: Partial<
    Pick<EditorMessages['code'], 'copy' | 'copyAria' | 'copied' | 'copyFailed'>
  >;
  commands?: Partial<
    Pick<EditorMessages['commands'], 'plainText' | 'diagram' | 'diagramError'>
  >;
  writing?: Partial<Pick<EditorMessages['writing'], 'load' | 'rating'>>;
  table?: Partial<Pick<EditorMessages['table'], 'label'>>;
  blockStyles?: Partial<Pick<EditorMessages['blockStyles'], 'failed'>>;
  image?: Partial<ReaderLightboxProps['labels']>;
  footnote?: Partial<
    Pick<EditorMessages['footnote'], 'notes' | 'back' | 'ref'>
  >;
};

export interface ReaderOptions extends ReaderFeatures {
  /** The blocks made with `defineBlock`, the same list as for `Editor`. */
  extensions?: readonly EditorExtension[];
  /** Replaces blocks by node type, including types the editor does not know. */
  components?: Partial<Record<string, ComponentType<ReaderBlockProps>>>;
  className?: string;
  /** Language of the text, for hyphenation and screen readers. */
  lang?: string;
  /** Side the page starts from. Each block still follows its own letters. */
  dir?: 'ltr' | 'rtl';
  /** Same values as the editor's `variants`. Needs `heroui-editor/reader.css`. */
  variants?: Pick<EditorVariants, 'table' | 'heading'>;
  messages?: ReaderMessages;
  /** Goes before heading ids. Set it when a page shows several documents. */
  idPrefix?: string;
  /** Suggestions still open: show the proposed text (default) or the old text. */
  pending?: PendingExportMode;
  /** Load YouTube previews; Figma and X load after a click. Off shows links. */
  embeds?: boolean;
  /** Wrap long code lines. Matches the editor's `codeBlockWrap`. */
  codeBlockWrap?: boolean;
}

export interface DocumentReaderProps extends ReaderOptions {
  document: ReaderInput;
}
