import { Languages, ListChecks, Star } from 'lucide-react';
import { FeedbackNode, RubyNode } from '../annotation-nodes.tsx';
import { defineNodeBlock } from '../define-node-block.ts';

/** They ask for their text first, in a dialog. */
export const ruby = defineNodeBlock({
  type: 'ruby',
  label: 'Ruby reading',
  icon: Languages,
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
  icon: Star,
  nodes: [FeedbackNode],
});
