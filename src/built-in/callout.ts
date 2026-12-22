import { Info } from 'lucide-react';
import { registerFrameKeys } from '../block-frame-keys.ts';
import { calloutTransformer } from '../callout-markdown.ts';
import { $createEmptyCallout, CalloutNode } from '../callout-node.ts';
import { defineNodeBlock } from '../define-node-block.ts';

export const callout = defineNodeBlock({
  type: 'callout',
  label: 'Callout',
  hint: '!',
  icon: Info,
  group: 'layout',
  nodes: [CalloutNode],
  create: $createEmptyCallout,
  markdown: [calloutTransformer],
  register: (editor) => registerFrameKeys(editor, CalloutNode),
});
