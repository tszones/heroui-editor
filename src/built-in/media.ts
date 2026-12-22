import { FileUp, Film, PanelsTopLeft, Sigma } from 'lucide-react';
import { defineNodeBlock } from '../define-node-block.ts';
import { embedTransformer } from '../embed.ts';
import { EmbedNode } from '../embed-node.tsx';
import { EquationNode } from '../equation-node.tsx';
import { FileNode } from '../file-node.tsx';
import { displayMath, inlineMath } from '../markdown-equation.ts';
import { fileTransformer } from '../markdown-files.ts';
import { VideoNode } from '../video-node.tsx';

/** Both ask for an address or a formula first, in a dialog. */
export const embed = defineNodeBlock({
  type: 'embed',
  label: 'Embed media',
  icon: PanelsTopLeft,
  nodes: [EmbedNode],
  markdown: [embedTransformer],
});

/** Both start with a file from the reader's computer. */
export const files = [
  defineNodeBlock({
    type: 'video',
    label: 'Video',
    icon: Film,
    nodes: [VideoNode],
    markdown: [fileTransformer],
  }),
  defineNodeBlock({
    type: 'file',
    label: 'File',
    icon: FileUp,
    nodes: [FileNode],
    markdown: [fileTransformer],
  }),
];

export const equation = defineNodeBlock({
  type: 'equation',
  label: 'Equation',
  icon: Sigma,
  nodes: [EquationNode],
  markdown: [displayMath, inlineMath],
});
