import { Editor } from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  UNDO_COMMAND,
} from 'lexical';
import React from 'react';
import { createRoot } from 'react-dom/client';
import '/styles.css';
const requests = [];
const selections = [];
const item = (title) => ({
  title,
  description: 'A description that wraps inside a narrow suggestion menu.',
  command: () => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) selection.insertText(title);
  },
});
function menuDefinitions(disabled, customSlash) {
  return [
    {
      trigger: '#',
      disabled,
      maxHeight: 180,
      items: ({ query }) =>
        Array.from({ length: 32 }, (_, i) => item('Topic ' + i)).filter((row) =>
          row.title.toLowerCase().includes(query.toLowerCase())
        ),
    },
    {
      trigger: '$',
      items: ({ query, signal }) =>
        new Promise((resolve) => requests.push({ query, signal, resolve })),
      onSelect: ({ item, query, editor }) => {
        selections.push({ query, before: $getRoot().getTextContent() });
        item.command(editor);
      },
      renderItem: ({ item }) =>
        React.createElement('span', { 'data-custom-option': '' }, item.title),
    },
    {
      trigger: '::',
      items: () => [item('Double colon')],
      allowedPrefixes: null,
    },
    ...(customSlash
      ? [
          {
            trigger: '/',
            startOfLine: true,
            items: () => [item('Custom slash')],
          },
        ]
      : []),
  ];
}

function bindEditor(editor) {
  Object.assign(window.fixture, {
    editor,
    undo: () => editor.dispatchCommand(UNDO_COMMAND),
    text: () => editor.getEditorState().read(() => $getRoot().getTextContent()),
    write: (text) =>
      editor.update(
        () => {
          const node = $createTextNode(text);
          $getRoot().clear().append($createParagraphNode().append(node));
          node.selectEnd();
        },
        { discrete: true }
      ),
  });
}

function Fixture() {
  const [readOnly, setReadOnly] = React.useState(false);
  const [disabled, setDisabled] = React.useState(false);
  const [customSlash, setCustomSlash] = React.useState(false);
  const menus = React.useMemo(
    () => menuDefinitions(disabled, customSlash),
    [disabled, customSlash]
  );
  window.fixture ??= {};
  Object.assign(window.fixture, {
    requests,
    selections,
    setReadOnly,
    setDisabled,
    setCustomSlash,
    resolve: (query, titles) =>
      [...requests]
        .reverse()
        .find((row) => row.query === query)
        ?.resolve(titles.map(item)),
  });
  return React.createElement(FixtureView, { readOnly, menus });
}

function FixtureView({ readOnly, menus }) {
  return React.createElement(
    'main',
    {
      style: {
        maxWidth: 760,
        margin: '24px auto',
        padding: 8,
        minHeight: 1600,
      },
    },
    React.createElement(Editor, {
      'aria-label': 'Trigger document',
      toolbar: false,
      selectionToolbar: false,
      className: 'h-64',
      placeholder: '',
      readOnly,
      suggestionMenus: menus,
      mentions: [{ id: 'mina', name: 'Mina' }],
      completions: ['release notes'],
      messages: {
        writing: { suggestions: 'Trigger choices', noResults: 'Nothing found' },
      },
      onEditorReady: bindEditor,
    }),
    React.createElement(
      'button',
      { id: 'after', type: 'button', style: { marginTop: 16 } },
      'After editor'
    )
  );
}
createRoot(document.getElementById('fixture')).render(
  React.createElement(Fixture)
);
