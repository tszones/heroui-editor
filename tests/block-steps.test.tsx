import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { steps } from '../site/registry/block-steps.tsx';
import { DocumentReader } from '../src/reader.tsx';

const step = (title: string, isDone: boolean) => ({
  type: 'step',
  version: 1,
  isDone,
  children: [
    {
      type: 'heading',
      tag: 'h3',
      version: 1,
      children: [{ type: 'text', text: title, version: 1 }],
    },
  ],
});

test('steps that were saved as done count from the start', () => {
  const children = [step('Fold', true), step('Pack', false), step('Go', false)];
  const list = { type: 'steps', version: 1, look: 'check', children };
  const document = JSON.stringify({
    root: { type: 'root', version: 1, children: [list] },
  });
  const html = renderToStaticMarkup(
    <DocumentReader document={document} extensions={[steps]} />
  );
  expect(html).toContain('1 / 3');
  expect(html).toContain('aria-valuenow="1"');
});
