export type DocxErrorCode =
  | 'not-docx'
  | 'old-word'
  | 'encrypted'
  | 'damaged'
  | 'too-large';

const messages: Record<DocxErrorCode, string> = {
  'not-docx': 'This is not a Word document (.docx).',
  'old-word':
    'This is an old Word document (.doc). Open it in Word, save it as .docx and try again.',
  encrypted:
    'This document has a password. Open it in Word, remove the password and try again.',
  damaged: 'This document is damaged and cannot be read.',
  'too-large': 'This document is too large to open here.',
};

/** `code` says what is wrong, so you can show your own sentence for it. */
export class DocxError extends Error {
  readonly code: DocxErrorCode;

  constructor(code: DocxErrorCode, detail?: string) {
    super(detail ? `${messages[code]} ${detail}` : messages[code]);
    this.name = 'DocxError';
    this.code = code;
  }
}
