import { expect, test } from 'bun:test';
import { AttachmentStore } from '../src/attachments.ts';

const plan = new File(['1'], 'Plan.PDF', { type: 'application/pdf' });
const unknown = new File(['1'], 'notes', { type: '' });

const problems = (accept: string) => {
  const store = new AttachmentStore({ accept });
  store.add([plan, unknown]);
  return store.getSnapshot().map(({ problem }) => problem);
};

test('`accept` means the same as on a file input', () => {
  expect(problems('*/*')).toEqual([undefined, undefined]);
  expect(problems('image/*, .pdf')).toEqual([undefined, 'type']);
  expect(problems('application/*')).toEqual([undefined, 'type']);
  expect(problems('image/png')).toEqual(['type', 'type']);
});
