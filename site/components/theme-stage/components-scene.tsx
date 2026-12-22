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
import { Notices, Piece, SelectionBar, SlashPiece } from './pieces.tsx';
import { leadParagraph } from './release-notes.ts';

/** Replaces the empty document with one block. */
function $only(node: LexicalNode) {
  $getRoot().clear().append(node);
}

/** The poll and the rating are the same kind of block with other content. */
function FeedbackPiece({
  name,
  label,
  ...content
}: { name: string; label: string } & Parameters<
  typeof $createFeedbackNode
>[0]) {
  return (
    <Piece
      name={name}
      ariaLabel={label}
      markdown=""
      after={() => $only($createFeedbackNode(content))}
    />
  );
}

const code = [
  '```tsx',
  "import { Editor } from 'heroui-editor';",
  '',
  'export function Notes() {',
  '  return (',
  '    <Editor',
  '      toolbar="compact"',
  '      blockHandle',
  '      comments',
  '      onChange={save}',
  '    />',
  '  );',
  '}',
  '```',
].join('\n');

export function ComponentsScene() {
  const { t } = useI18n();
  const copy = t.themes.pieces;
  const { poster } = t;
  const list = useRef<LexicalEditor>(null);
  const row = (cells: readonly string[]) =>
    `| ${cells.slice(0, 3).join(' | ')} |`;
  const table = [
    row(poster.columns),
    row(['---', '---', '---']),
    ...poster.rows.map(row),
  ].join('\n');
  const checks = poster.checks
    .map((item, index) => `- [${index ? ' ' : 'x'}] ${item}`)
    .join('\n');
  return (
    <div className="scene-components">
      <div className="piece-column">
        <Piece name="code" ariaLabel={copy.code} markdown={code} />
        <FeedbackPiece
          name="poll"
          label={copy.poll}
          kind="poll"
          text={copy.question}
          options={[...copy.options]}
          selected={[copy.options[0] ?? '']}
        />
        <Piece
          name="quote"
          ariaLabel={copy.quote}
          markdown=""
          after={() =>
            $only($createPullQuoteNode().append($createTextNode(poster.quote)))
          }
        />
        <Piece
          name="lead"
          ariaLabel={copy.text}
          markdown={leadParagraph(poster)}
        />
      </div>
      <div className="piece-column">
        <Piece name="line" ariaLabel={copy.line} markdown={copy.sentence}>
          <SelectionBar />
        </Piece>
        <Piece name="table" ariaLabel={copy.table} markdown={table} />
        <Notices />
        <FeedbackPiece
          name="review"
          label={copy.review}
          kind="review"
          text={copy.praise}
          rating={4}
        />
      </div>
      <div className="piece-column">
        <SlashPiece target={() => list.current} />
        <Piece
          name="list"
          ariaLabel={copy.list}
          markdown={checks}
          onEditorReady={(editor) => {
            list.current = editor;
          }}
        />
      </div>
    </div>
  );
}
