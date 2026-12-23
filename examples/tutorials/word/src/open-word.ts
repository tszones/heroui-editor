import type { DocxResult } from 'heroui-editor/docx';

export type OpenedFile = DocxResult & { name: string; openedAt: number };

/** Reads the file in this browser. Nothing is uploaded. */
export async function openWord(file: File): Promise<OpenedFile> {
  // The reader is downloaded with the first file, not with the page.
  const { fromDocx } = await import('heroui-editor/docx');
  const result = await fromDocx(file);
  return {
    ...result,
    name: file.name.replace(/\.docx$/i, ''),
    openedAt: Date.now(),
  };
}
