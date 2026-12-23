import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { $getRoot, $isTextNode, createEditor } from 'lexical';
import { inlineFormatsSeed } from '../site/document-seeds.ts';
import { exportMarkdown, importMarkdown } from '../src/document-io.ts';

const root = join(import.meta.dir, '..');
const require = createRequire(join(root, 'package.json'));
const styles = readFileSync(join(root, 'site/styles.css'), 'utf8');
const fonts = readFileSync(join(root, 'site/fonts.css'), 'utf8');

function fontFaces(css: string) {
  return [...css.matchAll(/@font-face\s*\{([^}]+)\}/g)].map((match) => {
    const body = match[1] ?? '';
    const prop = (name: string) =>
      body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim() ?? '';
    return {
      family: prop('font-family').replaceAll(/['"]/g, ''),
      style: prop('font-style'),
      weight: prop('font-weight'),
      range: prop('unicode-range'),
    };
  });
}

test('site loads real italic faces and only synthesizes missing styles', () => {
  // The entry points at the local face sheet, which only declares the Latin
  // files the site renders instead of every @fontsource subset.
  expect(styles).toContain('@import "./fonts.css";');
  expect(fonts).not.toContain('@import "@fontsource');
  expect(fonts).not.toContain('opsz-italic');
  expect(fonts).not.toContain('standard-italic');
  expect(styles).not.toMatch(/font-synthesis:\s*none/);
  expect(styles).toMatch(/font-synthesis:\s*style/);

  const faces = fontFaces(fonts);
  const interFaces = faces.filter((face) => face.family === 'Inter Variable');
  expect(interFaces.map((face) => face.style).sort()).toEqual([
    'italic',
    'normal',
  ]);
  expect(interFaces.every((face) => face.weight === '100 900')).toBe(true);
  expect(interFaces.every((face) => face.range.includes('U+0000-00FF'))).toBe(
    true
  );
  for (const weight of ['400', '500']) {
    const mono = faces.filter(
      (face) => face.family === 'Geist Mono' && face.weight === weight
    );
    expect(mono.map((face) => face.style).sort()).toEqual(['italic', 'normal']);
    expect(mono.every((face) => face.range.includes('U+0000-00FF'))).toBe(true);
  }
  expect(
    faces.some((face) => face.family === 'Inter Display Variable')
  ).toBe(true);
  expect(faces.some((face) => face.family === 'Anton')).toBe(true);
  expect(faces.some((face) => face.family === 'Share Tech Mono')).toBe(true);

  const inter = fontFaces(
    readFileSync(
      require.resolve('@fontsource-variable/inter/wght-italic.css'),
      'utf8'
    )
  );
  expect(inter.length).toBeGreaterThan(0);
  expect(inter.every((face) => face.family === 'Inter Variable')).toBe(true);
  expect(inter.every((face) => face.style === 'italic')).toBe(true);
  expect(inter.every((face) => face.weight === '100 900')).toBe(true);
  expect(inter.some((face) => face.range.includes('U+0000-00FF'))).toBe(true);

  for (const weight of ['400', '500']) {
    const mono = fontFaces(
      readFileSync(
        require.resolve(`@fontsource/geist-mono/${weight}-italic.css`),
        'utf8'
      )
    );
    expect(mono.length).toBeGreaterThan(0);
    expect(mono.every((face) => face.family === 'Geist Mono')).toBe(true);
    expect(mono.every((face) => face.style === 'italic')).toBe(true);
    expect(mono.every((face) => face.weight === weight)).toBe(true);
    expect(mono.some((face) => face.range.includes('U+0000-00FF'))).toBe(true);
  }
});

function italicText(editor: ReturnType<typeof createEditor>) {
  return editor.getEditorState().read(() =>
    $getRoot()
      .getAllTextNodes()
      .filter((node) => $isTextNode(node) && node.hasFormat('italic'))
      .map((node) => node.getTextContent())
  );
}

test('markdown import and export keep latin and CJK italic', () => {
  const editor = createEditor({
    onError(error) {
      throw error;
    },
  });
  const source = 'Before *italic* and *斜体* after.';
  importMarkdown(editor, source);
  expect(italicText(editor)).toEqual(['italic', '斜体']);
  expect(exportMarkdown(editor).trim()).toBe(source);
});

test('inline format seed marks the italic run', () => {
  const editor = createEditor({
    onError(error) {
      throw error;
    },
  });
  editor.update(() => inlineFormatsSeed(), { discrete: true });
  expect(italicText(editor)).toEqual(['italic']);
});
