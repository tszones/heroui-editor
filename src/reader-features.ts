import { isHighlighted } from './reader-code-block.tsx';
import { type ReaderNode, readReaderDocument } from './reader-json.ts';
import type { ReaderFeatures } from './reader-types.ts';

/** A file that fails to download costs its feature, not the article. */
const failed = () => null;

/**
 * Loads only what this document needs: KaTeX for equations, Mermaid for
 * diagrams, Prism for code saved without colors. Spread the result on
 * `DocumentReader`. A plain article loads nothing.
 */
export async function loadReaderFeatures(
  document: unknown
): Promise<ReaderFeatures> {
  let math = false;
  let diagram = false;
  let highlight = false;
  const visit = (node: ReaderNode) => {
    if (node.type === 'equation') math = true;
    if (node.type === 'code' && node.language === 'mermaid') diagram = true;
    else if (node.type === 'code' && node.language && !isHighlighted(node))
      highlight = true;
    node.children?.forEach(visit);
    Object.values(node.$slots ?? {}).forEach(visit);
  };
  readReaderDocument(document).nodes.forEach(visit);
  const [mathModule, diagramModule, codeModule] = await Promise.all([
    math ? import('./reader-math.ts').catch(failed) : null,
    diagram ? import('./reader-mermaid.tsx').catch(failed) : null,
    highlight ? import('./reader-code.ts').catch(failed) : null,
  ]);
  return {
    ...(mathModule && { math: mathModule.renderMath }),
    ...(diagramModule && { diagram: diagramModule.MermaidDiagram }),
    ...(codeModule && { highlight: codeModule.highlightCode }),
  };
}
