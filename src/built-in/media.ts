import { defineNodeBlock } from '../define-node-block.ts';
import { EmbedNode } from '../embed-node.tsx';
import { EquationNode } from '../equation-node.tsx';
import { FileNode } from '../file-node.tsx';
import { $liftImage } from '../image-lift.ts';
import { lateIcon } from '../late-icon.tsx';
import { VideoNode } from '../video-node.tsx';

/** Both ask for an address or a formula first, in a dialog. */
export const embed = defineNodeBlock({
  type: 'embed',
  label: 'Embed media',
  icon: lateIcon('PanelsTopLeft'),
  nodes: [EmbedNode],
});

/** Both start with a file from the reader's computer. */
export const files = [
  defineNodeBlock({
    type: 'video',
    label: 'Video',
    icon: lateIcon('Film'),
    nodes: [VideoNode],
    register: (editor) => editor.registerNodeTransform(VideoNode, $liftImage),
  }),
  defineNodeBlock({
    type: 'file',
    label: 'File',
    icon: lateIcon('FileUp'),
    nodes: [FileNode],
    register: (editor) => editor.registerNodeTransform(FileNode, $liftImage),
  }),
];

export const equation = defineNodeBlock({
  type: 'equation',
  label: 'Equation',
  icon: lateIcon('Sigma'),
  nodes: [EquationNode],
});
