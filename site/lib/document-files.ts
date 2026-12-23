import { importMarkdown } from 'heroui-editor';
import {
  $createParagraphNode,
  $getRoot,
  type LexicalEditor,
} from 'heroui-editor/runtime';
import type { CleanResult } from './clean-markdown.ts';
import { zip } from './zip.ts';

export function clearDocument(editor: LexicalEditor) {
  editor.update(
    () => {
      $getRoot().clear().append($createParagraphNode()).selectEnd();
    },
    { discrete: true, tag: 'history-push' }
  );
}

/** Goes the way of a real paste, so both give the same document. */
export function pasteHtml(editor: LexicalEditor, html: string) {
  clearDocument(editor);
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/html', html);
  const event = new ClipboardEvent('paste', {
    bubbles: true,
    cancelable: true,
  });
  // Firefox leaves out the data that its constructor gets.
  Object.defineProperty(event, 'clipboardData', { value: clipboardData });
  editor.getRootElement()?.dispatchEvent(event);
}

const markup =
  /<\/(?:p|div|h[1-6]|ul|ol|li|table|html|body|section|article|a|span|b|strong)>/i;

/** Someone pasted the source of a page instead of the page. */
export function htmlSourceIn(editor: LexicalEditor): string | null {
  const text = editor
    .getEditorState()
    .read(() => $getRoot().getTextContent())
    // Each line became a paragraph, and paragraphs are two breaks apart.
    .replaceAll('\n\n', '\n')
    .trim();
  return /^<[!a-z]/i.test(text) && markup.test(text) ? text : null;
}

const markdownName = /\.(?:md|markdown|mdown|mkd|txt)$/i;
const htmlName = /\.html?$/i;

export type OpenProblem = 'word' | 'format';

export function isDocumentFile({ name }: File) {
  return (
    markdownName.test(name) || htmlName.test(name) || /\.docx?$/i.test(name)
  );
}

/** Replaces the document with a file from this computer. */
export async function openDocumentFile(
  editor: LexicalEditor,
  file: File
): Promise<OpenProblem | null> {
  if (/\.docx?$/i.test(file.name)) return 'word';
  if (htmlName.test(file.name)) pasteHtml(editor, await file.text());
  else if (markdownName.test(file.name))
    importMarkdown(editor, await file.text());
  else return 'format';
  return null;
}

async function bytes(address: string) {
  return new Uint8Array(await (await fetch(address)).arrayBuffer());
}

/** One file, or a zip when pictures belong to it. */
export async function resultFile(
  { text, pictures }: CleanResult,
  extension: 'md' | 'html'
): Promise<{ name: string; data: Blob }> {
  const name = `document.${extension}`;
  if (!pictures.length)
    return { name, data: new Blob([text], { type: 'text/plain' }) };
  const files = await Promise.all(
    pictures.map(async (picture) => ({
      name: picture.name,
      data: await bytes(picture.source),
    }))
  );
  return {
    name: 'document.zip',
    data: zip([{ name, data: new TextEncoder().encode(text) }, ...files]),
  };
}

export function saveFile({ name, data }: { name: string; data: Blob }) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(data);
  link.download = name;
  link.click();
  // The browser reads the address after the click.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
