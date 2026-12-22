import { documentExcerpt, documentOutline } from 'heroui-editor/reader';

/** The first heading is the title, the first sentences are the description. */
export function describeDocument(content: unknown) {
  return {
    title: documentOutline(content)[0]?.text ?? 'Untitled',
    description: documentExcerpt(content, { length: 160 }),
  };
}
