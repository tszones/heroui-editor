import { ListChecks } from 'lucide-react';
import { FeedbackNode, RubyNode } from '../annotation-nodes.tsx';
import { defineNodeBlock } from '../define-node-block.ts';
import { lateIcon } from '../late-icon.tsx';

/** They ask for their text first, in a dialog. */
export const ruby = defineNodeBlock({
  type: 'ruby',
  label: 'Ruby reading',
  icon: lateIcon('Languages'),
  nodes: [RubyNode],
});

export const poll = defineNodeBlock({
  type: 'poll',
  label: 'Poll',
  icon: ListChecks,
  nodes: [FeedbackNode],
});

export const review = defineNodeBlock({
  type: 'review',
  label: 'Review',
  icon: lateIcon('Star'),
  nodes: [FeedbackNode],
});
