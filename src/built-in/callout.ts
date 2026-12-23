import { registerFrameKeys } from '../block-frame-keys.ts';
import { $createEmptyCallout, CalloutNode } from '../callout-node.ts';
import { defineNodeBlock } from '../define-node-block.ts';
import { lateIcon } from '../late-icon.tsx';

export const callout = defineNodeBlock({
  type: 'callout',
  label: 'Callout',
  hint: '!',
  icon: lateIcon('Info'),
  group: 'layout',
  nodes: [CalloutNode],
  create: $createEmptyCallout,
  register: (editor) => registerFrameKeys(editor, CalloutNode),
});
