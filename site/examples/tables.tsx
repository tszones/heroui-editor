import { Editor } from 'heroui-editor';

const tasks = [
  '| Task | Owner | Status |',
  '| --- | --- | --- |',
  '| Draft | Mina | Done |',
  '| Review | Leo | In progress |',
  '| Cover photo | Ada | Waiting for the printer |',
  '| Final copy | Mina | Not started |',
].join('\n');

export default function TablesExample() {
  return <Editor defaultValue={tasks} className="h-80" />;
}
