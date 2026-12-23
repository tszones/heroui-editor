import type { ReactNode } from 'react';
import type { ReaderNode } from './reader-json.ts';
import type { ResolvedReaderMessages } from './reader-messages.ts';
import type { ReaderOptions } from './reader-types.ts';

export interface ReaderScope {
  options: ReaderOptions;
  messages: ResolvedReaderMessages;
  /** The blocks of the document. */
  nodes: ReaderNode[];
  ids: Map<ReaderNode, string>;
  /** The number each footnote reference shows, from 1. */
  footnoteNumbers: Map<ReaderNode, number>;
  /** False for an HTML string, where nothing would react to a press. */
  interactive: boolean;
}

export interface RenderInput {
  node: ReaderNode;
  parent: ReaderNode;
  index: number;
  children: ReactNode;
  scope: ReaderScope;
}

export type Render = (input: RenderInput) => ReactNode;
