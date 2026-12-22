import { Editor } from 'heroui-editor';
import { defineTrigger } from 'heroui-editor/extend';
import { Hash } from 'lucide-react';

const topics = defineTrigger({
  trigger: '#',
  label: 'Topics',
  items: ({ query }) =>
    ['HeroUI', 'Lexical', 'React']
      .filter((title) => title.toLowerCase().includes(query.toLowerCase()))
      .map((title) => ({
        title,
        icon: Hash,
        run: ({ insertText }) => insertText(`#${title} `),
      })),
});

const currencies = defineTrigger({
  trigger: '$',
  label: 'Currencies',
  items: async ({ query, signal }) => {
    const codes = await Promise.resolve(['USD', 'EUR', 'CNY']);
    if (signal.aborted) return [];
    return codes
      .filter((title) => title.toLowerCase().startsWith(query.toLowerCase()))
      .map((title) => ({
        title,
        run: ({ insertText }) => insertText(title + ' '),
      }));
  },
  renderItem: ({ item }) => <span className="font-mono">{item.title}</span>,
});

const extensions = [topics, currencies];

export default function SuggestionMenusExample() {
  return (
    <Editor
      toolbar={false}
      selectionToolbar={false}
      className="h-64"
      placeholder=""
      extensions={extensions}
      mentions={[{ id: 'mina', name: 'Mina' }]}
      completions={['release notes']}
    />
  );
}
