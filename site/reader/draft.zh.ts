import type { SuggestedEdit } from 'heroui-editor';
import { documentOf, heading, p } from './json-blocks.ts';

export const draftZh = documentOf(
  heading(1, '这周六，一起来修东西'),
  p(
    '我们非常诚挚地邀请各位朋友把家里坏掉了的东西带过来，然后我们大家一起来对它进行修理。'
  ),
  p('上个月送来 44 件东西，其中有 31 件已经被成功地修好了。'),
  p('咖非是免费的，不需要花钱，蛋糕随意给。')
);

/** 模型对“改掉错字，写短一点”的回答。 */
export const draftEditsZh: SuggestedEdit[] = [
  {
    type: 'replace',
    targetText: '我们非常诚挚地邀请各位朋友把家里坏掉了的东西带过来',
    text: '家里坏了的东西，带过来',
  },
  {
    type: 'replace',
    targetText: '，然后我们大家一起来对它进行修理',
    text: '大家一起修',
  },
  {
    type: 'replace',
    targetText: '其中有 31 件已经被成功地修好了',
    text: '修好了 31 件',
  },
  { type: 'replace', targetText: '咖非', text: '咖啡' },
  { type: 'delete', targetText: '，不需要花钱' },
];
