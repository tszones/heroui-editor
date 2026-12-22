import { Alert } from '@heroui/react';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $createFeedbackNode,
  $createPullQuoteNode,
  applyLink,
  Editor,
  type EditorProps,
  markdownTransformers,
} from 'heroui-editor';
import {
  $createTextNode,
  $getRoot,
  $getSelection,
  type LexicalEditor,
  type LexicalNode,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { useEditorMessages } from '../../../src/editor-messages.tsx';
import { FloatingToolbarPanel } from '../../../src/floating-toolbar-panel.tsx';
import { slashItems } from '../../../src/slash-menu-items.ts';
import { localizeSlashItems } from '../../../src/slash-menu-labels.ts';
import { SlashMenuPanel } from '../../../src/slash-menu-panel.tsx';
import { useI18n } from '../../i18n/provider.tsx';
import { leadParagraph } from './release-notes.ts';

export function Piece({
  name,
  markdown,
  after,
  children,
  ...props
}: {
  name: string;
  markdown: string;
  after?: () => void;
  children?: ReactNode;
} & Pick<EditorProps, 'onEditorReady' | 'ariaLabel'>) {
  const { locale } = useI18n();
  return (
    <div className="piece" data-piece={name}>
      <Editor
        key={locale}
        canvas="transparent"
        locale={locale}
        tableHoverActions={false}
        toolbar={false}
        floatingToolbar={false}
        seed={() => {
          $convertFromMarkdownString(markdown, markdownTransformers);
          after?.();
        }}
        {...props}
      >
        {children}
      </Editor>
    </div>
  );
}

/** The insert menu as the editor draws it, open on the page. */
export function SlashPiece({ target }: { target: () => LexicalEditor | null }) {
  const messages = useEditorMessages();
  const panel = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(1);
  const items = useMemo(
    () =>
      localizeSlashItems(
        slashItems.filter(({ id }) => id !== 'image').slice(0, 18),
        messages
      ),
    [messages]
  );
  return (
    <div className="piece" data-piece="slash">
      <SlashMenuPanel
        items={items}
        activeIndex={active}
        panel={panel}
        position={{ position: 'static', width: '100%', maxWidth: 'none' }}
        onHover={setActive}
        onSelect={(item) => {
          const editor = target();
          editor?.update(() => {
            const end = $getRoot().selectEnd();
            item.run(editor, () => undefined, $getSelection() ?? end);
          });
        }}
      />
    </div>
  );
}

/** Selects the marked words, so the buttons act on what they float over. */
function $selectMarked() {
  if ($getSelection()) return;
  const marked = $getRoot()
    .getAllTextNodes()
    .find((node) => node.hasFormat('highlight'));
  marked?.select(0, marked.getTextContentSize());
}

export function SelectionBar() {
  const [editor] = useLexicalComposerContext();
  const { floatingToolbar } = useEditorMessages();
  const select = () =>
    editor.update($selectMarked, {
      discrete: true,
      tag: SKIP_DOM_SELECTION_TAG,
    });
  return (
    <div
      className="piece-toolbar"
      role="toolbar"
      aria-label={floatingToolbar.label}
      onFocusCapture={select}
      onPointerDownCapture={select}
    >
      <FloatingToolbarPanel
        onLink={() => {
          const selection = editor.getEditorState().read($getSelection);
          applyLink(editor, 'https://heroui-editor.tszones.com', selection);
        }}
      />
    </div>
  );
}

export function Notices() {
  const { notices } = useI18n().t.themes;
  return (['success', 'warning', 'danger'] as const).map((status) => (
    <Alert key={status} status={status}>
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{notices[status][0]}</Alert.Title>
        <Alert.Description>{notices[status][1]}</Alert.Description>
      </Alert.Content>
    </Alert>
  ));
}
