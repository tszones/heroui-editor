import { CodeNode } from '@lexical/code';
import { demandPart } from './demand-part.tsx';
import { demandStore } from './demand-store.ts';
import { retryImport } from './retry-import.ts';
import { useNodeSlots } from './use-node-slots.ts';

const layer = demandStore(
  retryImport('code-layer', () => import('./code-layer.tsx'))
);
const Parts = demandPart(layer, (all) => all.CodeLayer, {
  name: ({ blocks }) => blocks.code,
});

/** The source stays editable while its headers and diagrams arrive. */
export function CodeLayerOnDemand() {
  const slots = useNodeSlots(CodeNode, ':scope > [data-code-header]');
  return slots.size ? <Parts /> : null;
}
