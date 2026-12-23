'use client';

/** Opens Word documents in `Editor`. To convert them in a script, use `heroui-editor/docx`. */
import { FileText } from 'lucide-react';
import { type CommandDefinition, defineCommand } from './define-command.ts';
import type { DocxOptions, DocxResult } from './docx/context.ts';
import { DocxError, type DocxErrorCode } from './docx/errors.ts';
import { imageUploadState } from './image-upload-state.ts';
import type { LocalizedText } from './localized-text.ts';

export interface WordFilesOptions
  extends Pick<DocxOptions, 'changes' | 'resolveUrl' | 'maxSize'> {
  /**
   * Stores the pictures. Without it, the `uploadImage` of the editor is used.
   * Without either, they are saved inside the document.
   */
  uploadImage?: DocxOptions['uploadImage'];
  /** Called after a file was added, for example to show `result.notes`. */
  onOpen?: (result: DocxResult, file: File) => void;
  /**
   * Called when a file could not be opened. The writer has been told why.
   * Also gets errors of your own functions.
   */
  onError?: (error: unknown, file: File) => void;
}

/** Shown to writers. `DocxError` has the English ones for scripts. */
const reasons: Record<DocxErrorCode, LocalizedText> = {
  'not-docx': {
    en: 'This is not a Word document (.docx).',
    'zh-CN': '这不是 Word 文档（.docx）。',
  },
  'old-word': {
    en: 'This is an old Word document (.doc). Open it in Word, save it as .docx and try again.',
    'zh-CN':
      '这是旧版 Word 文档（.doc）。请用 Word 打开，另存为 .docx 后再试。',
  },
  encrypted: {
    en: 'This document has a password. Remove it in Word and try again.',
    'zh-CN': '这份文档有密码。请在 Word 里去掉密码后再试。',
  },
  damaged: {
    en: 'This document is damaged and cannot be opened.',
    'zh-CN': '这份文档已损坏，打不开。',
  },
  'too-large': {
    en: 'This document is too large to open here.',
    'zh-CN': '这份文档太大，在这里打不开。',
  },
};
const failed: LocalizedText = {
  en: 'This document could not be added. Try again.',
  'zh-CN': '没能加入这份文档，请再试一次。',
};

/**
 * Opens Word documents in the editor: from the menus, and when one is dropped
 * or pasted. The reader itself is only downloaded for the first file.
 */
export function wordFiles({
  onOpen,
  onError,
  ...options
}: WordFilesOptions = {}): CommandDefinition {
  return defineCommand({
    id: 'word-document',
    label: { en: 'Word document', 'zh-CN': 'Word 文档' },
    icon: FileText,
    // Old files too, to say what to do with them instead of nothing.
    accept: '.docx,.docm,.dotx,.doc',
    keywords: ['docx', 'import', 'open', 'file', 'wps', '导入', '打开', '文件'],
    async run({ editor, files, insertDocument, notice }) {
      const problems: LocalizedText[] = [];
      for (const file of files) {
        notice({
          en: `Opening ${file.name}…`,
          'zh-CN': `正在打开 ${file.name}…`,
        });
        try {
          const { fromDocx } = await import('./docx/from-docx.ts');
          const result = await fromDocx(file, {
            uploadImage: imageUploadState(editor).uploader,
            ...options,
          });
          insertDocument(result.state);
          onOpen?.(result, file);
        } catch (error) {
          problems.push(
            error instanceof DocxError ? reasons[error.code] : failed
          );
          onError?.(error, file);
        }
      }
      notice(problems.at(-1) ?? null, 'error');
    },
  });
}
