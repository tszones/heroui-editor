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

export const letterEn = documentOf(
  heading(1, 'Repair café on Saturday'),
  p(
    'Bring something that stopped working and we will try to fix it together. Last month ',
    text('31 of 44 things', ['bold']),
    ' went home in one piece.'
  ),
  heading(2, 'Who can help with what'),
  table([
    ['Table', 'What we repair', 'With'],
    ['1', 'Lamps, radios, toasters', 'Joana'],
    ['2', 'Trousers, zips, bags', 'Emre'],
    ['3', 'Bicycles', 'Lotte'],
  ]),
  heading(2, 'Before you come'),
  list('bullet', [
    item('Take out the batteries and bring them along.'),
    item('Clean it. ', text('Really', ['italic']), ' clean it.'),
    item('Coffee is free, cake costs what you want to give.'),
  ]),
  p(
    'Reserve a place at ',
    link('https://example.com/repair', 'example.com/repair'),
    '. We open at 10 and close at 3.'
  ),
  hr(),
  p('See you there!')
);
