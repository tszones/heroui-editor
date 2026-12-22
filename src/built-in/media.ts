import { FileUp, Film, PanelsTopLeft, Sigma } from 'lucide-react';
import { defineNodeBlock } from '../define-node-block.ts';
import { EmbedNode } from '../embed-node.tsx';
import { EquationNode } from '../equation-node.tsx';
import { FileNode } from '../file-node.tsx';
import { VideoNode } from '../video-node.tsx';

/** Both ask for an address or a formula first, in a dialog. */
export const embed = defineNodeBlock({
  type: 'embed',
  label: 'Embed media',
  icon: PanelsTopLeft,
  nodes: [EmbedNode],
});

/** Both start with a file from the reader's computer. */
export const files = [
  defineNodeBlock({
    type: 'video',
    label: 'Video',
    icon: Film,
    nodes: [VideoNode],
  }),
  defineNodeBlock({
    type: 'file',
    label: 'File',
    icon: FileUp,
    nodes: [FileNode],
  }),
];

export const equation = defineNodeBlock({
  type: 'equation',
  label: 'Equation',
  icon: Sigma,
  nodes: [EquationNode],
});
