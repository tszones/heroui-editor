import {
  documentOf,
  heading,
  hr,
  item,
  link,
  list,
  p,
  table,
  text,
} from './json-blocks.ts';

export const letterZh = documentOf(
  heading(1, '这周六，一起来修东西'),
  p(
    '家里有坏了又舍不得扔的东西，带来大家一起修。上个月送来 44 件，',
    text('修好了 31 件', ['bold']),
    '。'
  ),
  heading(2, '哪张桌子修什么'),
  table([
    ['桌号', '修什么', '找谁'],
    ['1', '台灯、收音机、电饭煲', '阿岚'],
    ['2', '裤子、拉链、背包', '周师傅'],
    ['3', '自行车', '小满'],
  ]),
  heading(2, '来之前'),
  list('bullet', [
    item('电池先取出来，一起带来。'),
    item('擦干净，', text('真的', ['italic']), '要擦干净。'),
    item('咖啡免费，蛋糕随意给。'),
  ]),
  p(
    '在 ',
    link('https://example.com/repair', 'example.com/repair'),
    ' 预约位置，上午十点开门，下午三点结束。'
  ),
  hr(),
  p('周六见！')
);
