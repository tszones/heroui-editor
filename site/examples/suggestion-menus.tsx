import { Editor, type SuggestionMenuDefinition } from 'heroui-editor';
import { $getSelection, $isRangeSelection } from 'lexical';
import { Hash } from 'lucide-react';

function $insert(text: string) {
  const selection = $getSelection();
  if ($isRangeSelection(selection)) selection.insertText(text);
}

const suggestionMenus: readonly SuggestionMenuDefinition[] = [
  {
    trigger: '#',
    maxHeight: 240,
    items: ({ query }) =>
      ['HeroUI', 'Lexical', 'React']
        .filter((title) => title.toLowerCase().includes(query.toLowerCase()))
        .map((title) => ({
          id: title,
          title,
          icon: <Hash className="size-4 shrink-0 text-muted" />,
          command: () => $insert(`#${title} `),
        })),
  },
  {
    trigger: '$',
    items: async ({ query, signal }) => {
      const currencies = await Promise.resolve(['USD', 'EUR', 'CNY']);
      if (signal.aborted) return [];
      return currencies
        .filter((title) => title.toLowerCase().startsWith(query.toLowerCase()))
        .map((title) => ({ title, command: () => $insert(title + ' ') }));
    },
    renderItem: ({ item }) => <span className="font-mono">{item.title}</span>,
  },
];

export default function SuggestionMenusExample() {
  return (
    <Editor
      toolbar={false}
      floatingToolbar={false}
      className="h-64"
      placeholder=""
      suggestionMenus={suggestionMenus}
      mentions={[{ id: 'mina', name: 'Mina' }]}
      completions={['release notes']}
    />
  );
}
