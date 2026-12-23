import { expect, test } from 'bun:test';
import { chart } from '../site/registry/block-chart.tsx';
import { renderDocumentHtml } from '../src/reader.tsx';

const labels = (cells: string[][]) => {
  const document = {
    root: {
      type: 'root',
      version: 1,
      children: [
        { type: 'chart', version: 1, kind: 'bar', cells, children: [] },
      ],
    },
  };
  return [
    ...renderDocumentHtml(document, { extensions: [chart] }).matchAll(
      /<title>([^<]*)<\/title>/g
    ),
  ].map(([, label]) => label);
};

test('a chart reads numbers written with a decimal comma', () => {
  expect(
    labels([
      ['', 'Visits'],
      ['May', '1,5'],
      ['June', '2,50'],
      ['July', '1.234,5'],
    ])
  ).toEqual([
    'May · Visits · 1.5',
    'June · Visits · 2.5',
    'July · Visits · 1,234.5',
  ]);
});

test('a chart reads numbers with a currency, a percent or a minus sign', () => {
  expect(
    labels([
      ['', 'Sales'],
      ['May', '$1,234.50'],
      ['June', '12 %'],
      ['July', '−5'],
      ['Aug', '1 234'],
    ])
  ).toEqual([
    'May · Sales · 1,234.5',
    'June · Sales · 12',
    'July · Sales · -5',
    'Aug · Sales · 1,234',
  ]);
});
