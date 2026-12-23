import { Button, Input, Label, TextField } from '@heroui/react';
import { Editor, exportHtmlSource } from 'heroui-editor';
import { defineTrigger } from 'heroui-editor/extend';
import { DocumentReader } from 'heroui-editor/reader';
import {
  $create,
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $getState,
  $insertNodes,
  $isRangeSelection,
  $setState,
  createState,
  type EditorConfig,
  type LexicalEditor,
  type SerializedEditorState,
  type SerializedLexicalNode,
  TextNode,
} from 'heroui-editor/runtime';
import { useMemo, useState } from 'react';
import { useLocale } from 'react-aria-components';

export interface Variable {
  id: string;
  label: string;
  /** Written when there is no value. */
  fallback: string;
}

const variableId = createState('variable', {
  parse: (value) => (typeof value === 'string' ? value : ''),
});

/** Text the caret cannot enter. It is deleted, copied and formatted whole. */
export class VariableNode extends TextNode {
  $config() {
    return this.config('variable', {
      extends: TextNode,
      stateConfigs: [{ flat: true, stateConfig: variableId }],
    });
  }

  createDOM(config: EditorConfig) {
    const element = super.createDOM(config);
    element.className +=
      ' rounded-md bg-accent-soft px-1.5 py-0.5 text-accent-soft-foreground';
    element.dataset.variable = $getState(this, variableId);
    return element;
  }

  /** HTML gets `{{name}}`, which `registerVariables` reads back. */
  exportDOM(editor: LexicalEditor) {
    const output = super.exportDOM(editor);
    let inner = output.element;
    while (inner?.firstChild && inner.firstChild.nodeType === 1)
      inner = inner.firstChild as HTMLElement;
    if (inner) inner.textContent = `{{${$getState(this, variableId)}}}`;
    return output;
  }

  isTextEntity() {
    return true;
  }
}

function $createVariable(id: string, label: string) {
  const node = $create(VariableNode).setTextContent(label).setMode('token');
  return $setState(node, variableId, id);
}

/** Typed, pasted and imported `{{name}}` becomes a variable too. */
export function registerVariables(
  editor: LexicalEditor,
  variables: readonly Variable[]
) {
  const ids = variables.map(({ id }) => id).join('|');
  const token = new RegExp(`\\{\\{\\s*(${ids})\\s*\\}\\}`);
  return editor.registerNodeTransform(TextNode, (node) => {
    const match = token.exec(node.getTextContent());
    const variable = variables.find(({ id }) => id === match?.[1]);
    if (!match || !variable) return;
    if (!node.isSimpleText() || node.hasFormat('code')) return;
    const parts = node.splitText(match.index, match.index + match[0].length);
    const text = parts[match.index ? 1 : 0];
    const selection = $getSelection();
    const typing =
      $isRangeSelection(selection) && selection.anchor.key === text.getKey();
    const chip = $createVariable(variable.id, variable.label);
    text.replace(chip.setFormat(text.getFormat()).setStyle(text.getStyle()));
    if (typing) chip.selectNext(0, 0);
  });
}

export function variableMenu(variables: readonly Variable[], label: string) {
  return defineTrigger({
    trigger: '{{',
    label,
    items: ({ query }) =>
      variables
        .filter(({ id, label }) =>
          `${id} ${label}`.toLowerCase().includes(query.toLowerCase())
        )
        .map(({ id, label }) => ({
          title: label,
          run: ({ editor }) =>
            editor.update(() => {
              const selection = $getSelection();
              const chip = $createVariable(id, label);
              if ($isRangeSelection(selection))
                chip.setFormat(selection.format);
              $insertNodes([chip]);
            }),
        })),
  });
}

/** A copy of the document with text in place of every variable. */
export function fillVariables(
  document: SerializedEditorState,
  textFor: (id: string) => string
): SerializedEditorState {
  const fill = <T extends SerializedLexicalNode>(node: T): T => {
    if ('variable' in node)
      return {
        ...node,
        type: 'text',
        mode: 'normal',
        text: textFor(String(node.variable)),
      };
    if ('children' in node && Array.isArray(node.children))
      return { ...node, children: node.children.map(fill) };
    return node;
  };
  return { ...document, root: fill(document.root) };
}

const english = {
  variables: [
    { id: 'name', label: 'Name', fallback: 'there' },
    { id: 'company', label: 'Company', fallback: 'your team' },
  ],
  draft: [
    'Hi {{name}},',
    'Thanks for trying the editor. Everything is ready for {{company}}.',
  ],
  copy: 'Copy HTML',
  menu: 'Variables',
};

const chinese: typeof english = {
  variables: [
    { id: 'name', label: '姓名', fallback: '朋友' },
    { id: 'company', label: '公司名', fallback: '贵公司' },
  ],
  draft: ['{{name}}，你好：', '感谢试用编辑器，{{company}}的账号已经开通。'],
  copy: '复制 HTML',
  menu: '变量',
};

const sample: Record<string, string> = { name: 'Mina' };
const nodes = [VariableNode];

export default function VariablesExample() {
  const chineseUi = useLocale().locale.startsWith('zh');
  const { variables, draft, copy, menu } = chineseUi ? chinese : english;
  const extensions = useMemo(
    () => [variableMenu(variables, menu)],
    [variables, menu]
  );
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [content, setContent] = useState<SerializedEditorState | null>(null);
  const [values, setValues] = useState(sample);

  const fill = (document: SerializedEditorState) =>
    fillVariables(
      document,
      (id) =>
        values[id]?.trim() ||
        (variables.find((item) => item.id === id)?.fallback ?? '')
    );

  return (
    <div className="flex flex-col gap-4">
      <Editor
        nodes={nodes}
        extensions={extensions}
        seed={() => {
          const lines = draft.map((line) =>
            $createParagraphNode().append($createTextNode(line))
          );
          $getRoot()
            .clear()
            .append(...lines);
        }}
        onEditorReady={(ready) => {
          registerVariables(ready, variables);
          setEditor(ready);
        }}
        onChange={setContent}
        className="h-64"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {variables.map(({ id, label, fallback }) => (
          <TextField
            key={id}
            value={values[id] ?? ''}
            onChange={(value) => setValues({ ...values, [id]: value })}
          >
            <Label>{label}</Label>
            <Input placeholder={fallback} />
          </TextField>
        ))}
      </div>
      <div className="rounded-xl border border-separator bg-surface p-4">
        <DocumentReader document={content && fill(content)} />
      </div>
      <Button
        size="sm"
        variant="secondary"
        className="self-start"
        isDisabled={!editor}
        onPress={() =>
          editor &&
          navigator.clipboard.writeText(
            exportHtmlSource(editor, { prepare: fill })
          )
        }
      >
        {copy}
      </Button>
    </div>
  );
}
