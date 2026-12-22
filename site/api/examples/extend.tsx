import { Input } from '@heroui/react';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { CommandButtons, Editor, TriggerMenus } from 'heroui-editor';
import {
  type BlockDefinition,
  type BlockGroup,
  type BlockOptions,
  type BlockSettingsProps,
  type BlockViewProps,
  type CommandContext,
  type CommandDefinition,
  type CommandOptions,
  type CommandPlace,
  defineBlock,
  defineCommand,
  defineNodeBlock,
  defineTrigger,
  type EditorExtension,
  type NodeBlockDefinition,
  type NodeBlockOptions,
  type TriggerDefinition,
  type TriggerItem,
  type TriggerOptions,
} from 'heroui-editor/extend';
import { $createParagraphNode, type NodeKey, ParagraphNode } from 'lexical';
import { CalendarDays, Hash, Pilcrow } from 'lucide-react';
import { show } from './your-app.ts';

type Fact = { value: string; caption: string };

// #region defineBlock
export const fact = defineBlock({
  type: 'shop-fact',
  label: 'Fact',
  icon: Hash,
  data: { value: '42', caption: 'countries' },
  View: ({ data }) => (
    <p>
      <strong>{data.value}</strong> {data.caption}
    </p>
  ),
  toText: (data) => `${data.value} ${data.caption}`,
});
// #endregion

// #region BlockOptions BlockDefinition BlockGroup
const place: BlockGroup = 'layout';
const divider: BlockOptions<{ height: number }> = {
  type: 'shop-space',
  label: { en: 'Space', 'zh-CN': '空白' },
  icon: Pilcrow,
  group: place,
  data: { height: 40 },
  View: ({ data }) => <div style={{ height: data.height }} />,
  toText: () => '',
};
export const space: BlockDefinition<{ height: number }> = defineBlock(divider);
// #endregion

// #region BlockViewProps
export function FactView({ data, update, isEditable }: BlockViewProps<Fact>) {
  return (
    <Input
      aria-label="Number"
      value={data.value}
      readOnly={!isEditable}
      onChange={({ target }) => update({ value: target.value })}
    />
  );
}
// #endregion

// #region BlockSettingsProps
export function FactSettings({ data, update }: BlockSettingsProps<Fact>) {
  return (
    <Input
      aria-label="Caption"
      value={data.caption}
      onChange={({ target }) => update({ caption: target.value })}
    />
  );
}
// #endregion

// #region defineCommand
const today = defineCommand({
  id: 'today',
  label: 'Today',
  icon: CalendarDays,
  shortcut: 'Mod+Shift+L',
  run: ({ insertText }) => insertText(new Date().toLocaleDateString()),
});
// #endregion

// #region CommandOptions CommandDefinition CommandPlace
const places: CommandPlace[] = ['menu', 'toolbar', 'selection'];
const quotes: CommandOptions = {
  id: 'add-quotes',
  label: 'Add quotation marks',
  icon: Pilcrow,
  places,
  run: ({ selectedText, insertText }) => insertText(`“${selectedText}”`),
};
export const addQuotes: CommandDefinition = defineCommand(quotes);
// #endregion

// #region CommandContext
export async function translate({ selectedText, insertText }: CommandContext) {
  const body = selectedText;
  const answer = await fetch('/api/translate', { method: 'POST', body });
  if (answer.ok) insertText(await answer.text());
}
// #endregion

// #region defineTrigger
const variables = defineTrigger({
  trigger: '{{',
  label: 'Variables',
  items: ({ query }) => findVariables(query),
});
// #endregion

// #region TriggerItem
const findVariables = (query: string): TriggerItem[] =>
  ['name', 'company', 'order']
    .filter((name) => name.includes(query))
    .map((name) => ({
      title: name,
      run: ({ insertText }) => insertText(`{{${name}}}`),
    }));
// #endregion

// #region TriggerOptions TriggerDefinition
const topics: TriggerOptions = {
  trigger: '#',
  label: 'Topics',
  startOfLine: true,
  items: async ({ query, signal }) => {
    const answer = await fetch(`/api/topics?q=${query}`, { signal });
    return answer.json();
  },
};
export const topicMenu: TriggerDefinition = defineTrigger(topics);
// #endregion

// #region TriggerMenus
export const ownComposer = (
  <LexicalComposer initialConfig={{ namespace: 'notes', onError: show }}>
    <TriggerMenus triggers={[variables]} />
  </LexicalComposer>
);
// #endregion

// #region EditorExtension
const extensions: EditorExtension[] = [fact, today, variables];
export const extendedEditor = <Editor extensions={extensions} />;
// #endregion

// #region CommandButtons
export const ownToolbar = (
  <Editor extensions={extensions} toolbar={<CommandButtons />} />
);
// #endregion

class NoteNode extends ParagraphNode {
  static getType() {
    return 'shop-note';
  }
  static clone(node: NoteNode) {
    return new NoteNode(node.__key as NodeKey);
  }
}

// #region defineNodeBlock NodeBlockOptions NodeBlockDefinition
const note: NodeBlockOptions = {
  type: 'shop-note',
  label: 'Note',
  icon: Pilcrow,
  nodes: [NoteNode],
  create: () => new NoteNode(),
};
export const noteBlock: NodeBlockDefinition = defineNodeBlock(note);
// #endregion
show($createParagraphNode);
