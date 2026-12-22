import { expect, test } from 'bun:test';
import { renderToString } from 'react-dom/server';
import { Editor } from '../src/index.ts';

const text = {
  type: 'text',
  version: 1,
  text: 'Launch notes',
  detail: 0,
  format: 0,
  mode: 'normal',
  style: '',
};
const block = { version: 1, direction: null, format: '' as const, indent: 0 };
const saved = {
  root: {
    ...block,
    type: 'root',
    children: [{ ...block, type: 'paragraph', children: [text] }],
  },
};
const prompt = 'data-editor-placeholder';

test('an empty editor shows its prompt in the first paint', () => {
  expect(renderToString(<Editor />)).toContain(prompt);
  expect(renderToString(<Editor defaultValue="" />)).toContain(prompt);
});

test('a given document never starts with the prompt on top of it', () => {
  const state = JSON.stringify(saved);
  expect(renderToString(<Editor defaultValue={state} />)).not.toContain(prompt);
  expect(renderToString(<Editor seed={() => {}} />)).not.toContain(prompt);
});
