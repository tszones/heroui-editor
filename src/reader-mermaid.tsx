'use client';

import { DiagramPreview } from './diagram-preview.tsx';
import type { ReaderDiagramProps } from './reader-types.ts';

/** Draws the diagram in the browser, below its source. */
export function MermaidDiagram(props: ReaderDiagramProps) {
  return <DiagramPreview {...props} />;
}
