import { Editor } from 'heroui-editor';

const checklist = [
  '## Release checklist',
  '',
  'Draft the notes, review the draft with Mina, then publish the draft.',
  '',
  '- Draft the changelog',
  '- Share the draft',
  '',
  '| Step | Owner |',
  '| --- | --- |',
  '| Draft | Mina |',
  '| Review | Leo |',
  '',
  'Press Ctrl or Command F to search this document, and open the replace row',
  'to change every draft at once.',
].join('\n');

export default function FindReplaceExample() {
  return <Editor defaultValue={checklist} className="h-80" />;
}
