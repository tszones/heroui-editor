import { expect, test } from 'bun:test';
import { LinkNode } from '@lexical/link';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  createEditor,
} from 'lexical';
import { exportMarkdown, importMarkdown } from '../src/document-io.ts';
import { $pasteEmbed } from '../src/embed.ts';
import { $createEmbedNode, EmbedNode } from '../src/embed-node.tsx';
import { loadsEmbedByDefault, parseEmbed } from '../src/embed-url.ts';
import { $createEquationNode, EquationNode } from '../src/equation-node.tsx';
import { insertValue } from '../src/insert-menu.tsx';

function setup() {
  const editor = createEditor({
    nodes: [EmbedNode, EquationNode, LinkNode],
    onError(error) {
      throw error;
    },
  });
  editor.update(() => $getRoot().append($createParagraphNode()).selectEnd(), {
    discrete: true,
  });
  return editor;
}

const video = 'https://youtu.be/M7lc1UVf-VE?si=share';
const canonical = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
const design =
  'https://www.figma.com/design/1234567890abcdefghijkl/Notes?node-id=1';
const post = 'https://twitter.com/author/status/12345678';

test('keeps provider IDs and drops unrelated parameters', () => {
  for (const url of [
    video,
    canonical,
    'https://m.youtube.com/shorts/M7lc1UVf-VE',
  ]) {
    const source = parseEmbed(url);
    expect(source?.url).toBe(canonical);
    expect(source?.frame).toBe(
      'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE'
    );
  }
  expect(parseEmbed(post)?.url).toBe('https://x.com/i/web/status/12345678');
  expect(parseEmbed(design)?.url).toBe(design.split('/Notes')[0]);
  for (const url of [post, design, video]) {
    const source = parseEmbed(url);
    expect(parseEmbed(source?.url ?? '')).toEqual(source);
  }
});

test('YouTube previews load by default while Figma and X wait for a click', () => {
  const loadsByDefault = (url: string) => {
    const source = parseEmbed(url);
    if (!source) throw new Error('Expected a supported embed URL');
    return loadsEmbedByDefault(source);
  };
  expect(loadsByDefault(video)).toBe(true);
  expect(loadsByDefault(canonical)).toBe(true);
  expect(loadsByDefault(design)).toBe(false);
  expect(loadsByDefault(post)).toBe(false);
});

test('rejects lookalike domains, credentials, unsafe schemes, ports and malformed IDs', () => {
  for (const url of [
    'https://www.youtube.com.example.org/watch?v=M7lc1UVf-VE',
    'https://someone@youtu.be/M7lc1UVf-VE',
    'http://youtu.be/M7lc1UVf-VE',
    'https://youtu.be:8888/M7lc1UVf-VE',
    'https://youtu.be/%3Cscript%3E',
    'https://www.youtube.com/watch?v=not-a-video-id',
    'https://x.com/user/status/3abc',
    'javascript:alert(1)',
    'https://figma.com/file/short',
    'text ' + video,
  ])
    expect(parseEmbed(url)).toBeNull();
  const editor = setup();
  expect(() =>
    editor.update(() => $createEmbedNode('https://example.org'), {
      discrete: true,
    })
  ).toThrow();
});

test('only takes over a paste at a standalone empty paragraph', () => {
  const editor = setup();
  editor.update(
    () => {
      expect($pasteEmbed(editor, video)).toBe(true);
      expect($getRoot().getFirstChild()).toBeInstanceOf(EmbedNode);
      expect($getRoot().getLastChild()?.getType()).toBe('paragraph');
      const selection = $getSelection();
      if ($isRangeSelection(selection)) selection.insertText('linked');
      expect($pasteEmbed(editor, video)).toBe(false);
      const last = $getRoot().getLastDescendant();
      if ($isTextNode(last)) last.select(0, 5);
      expect($pasteEmbed(editor, video)).toBe(false);
    },
    { discrete: true }
  );
  editor.setEditable(false);
  editor.update(
    () => {
      $getRoot().append($createParagraphNode()).selectEnd();
      expect($pasteEmbed(editor, video)).toBe(false);
    },
    { discrete: true }
  );
});

test('round trips all providers and both equation modes through JSON', () => {
  const editor = setup();
  editor.update(
    () => {
      $getRoot()
        .clear()
        .append(
          $createEmbedNode(video),
          $createEmbedNode(post),
          $createEmbedNode(design),
          $createEquationNode('x^2'),
          $createParagraphNode().append($createEquationNode('y', true))
        );
    },
    { discrete: true }
  );
  const json = JSON.stringify(editor.getEditorState());
  expect(json).not.toContain('frame');
  expect(json).not.toContain('si=share');
  const restored = setup();
  restored.setEditorState(restored.parseEditorState(json));
  expect(restored.getEditorState().toJSON()).toEqual(
    editor.getEditorState().toJSON()
  );
});

test('exports marked links and equations and restores only explicit media syntax', async () => {
  const editor = setup();
  editor.update(
    () => {
      $getRoot()
        .clear()
        .append(
          $createEmbedNode(video),
          $createEquationNode('x^2 + y^2'),
          $createParagraphNode().append(
            $createTextNode('Area '),
            $createEquationNode('\\pi r^2', true),
            $createTextNode('.')
          )
        );
    },
    { discrete: true }
  );
  const md = exportMarkdown(editor);
  expect(md).toContain('[Embed YouTube](' + canonical + ')');
  expect(md).toContain('$$x^2 + y^2$$');
  expect(md).toContain('Area \\(\\pi r^2\\).');
  const restored = setup();
  importMarkdown(restored, md + '\n\n[Video](' + canonical + ')');
  await Promise.resolve();
  restored.read(() => {
    const nodes = $getRoot().getChildren();
    expect(nodes[0]).toBeInstanceOf(EmbedNode);
    expect(nodes[1]).toBeInstanceOf(EquationNode);
    const third = nodes[2];
    if (!$isElementNode(third)) throw new Error('Missing equation block');
    const children = third.getChildren();
    expect(children[1]).toBeInstanceOf(EquationNode);
    expect(children[1].getTextContent()).toBe('\\pi r^2');
    const last = nodes.at(-1);
    expect($isElementNode(last) ? last.getFirstChild() : null).toBeInstanceOf(
      LinkNode
    );
  });
});

test('dialog insertion respects a saved range and read-only mode', async () => {
  const editor = setup();
  editor.update(
    () => {
      const text = $createTextNode('Before after');
      $getRoot().clear().append($createParagraphNode().append(text));
      text.select(7, 7);
    },
    { discrete: true }
  );
  const selection = editor.read(() => $getSelection()?.clone() ?? null);
  editor.update(() => $getRoot().selectEnd(), { discrete: true });
  insertValue(editor, { action: 'date', selection }, '2026-04-03 ');
  await Promise.resolve();
  expect(editor.read(() => $getRoot().getTextContent())).toBe(
    'Before 2026-04-03 after'
  );
  editor.setEditable(false);
  insertValue(editor, { action: 'equation', selection }, 'x', true);
  await Promise.resolve();
  expect(editor.read(() => $getRoot().getTextContent())).toBe(
    'Before 2026-04-03 after'
  );
});
