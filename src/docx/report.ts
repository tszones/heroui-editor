import {
  type MigrationFeature,
  type MigrationNote,
  MigrationReport,
  Notes,
} from '../migrate/report.ts';

/** What a note is about. The names are stable, so scripts can filter on them. */
export type DocxFeature =
  | MigrationFeature
  | 'chart'
  | 'comment'
  | 'embedded-object'
  | 'footnote'
  | 'formula'
  | 'header-footer'
  | 'hidden-text'
  | 'image-upload'
  | 'list-number'
  | 'page-break'
  | 'paragraph-layout'
  | 'revision'
  | 'shape'
  | 'symbol'
  | 'table-of-contents'
  | 'text-box';

export interface DocxNote {
  feature: DocxFeature;
  /**
   * `removed`: not in the new document. `changed`: still there, in another form.
   */
  result: 'removed' | 'changed';
  /** What it was in the file, such as the words of a header. */
  value: unknown;
  /** Where it was, such as `block 12` or `footnote 3`, once per occurrence. */
  at: string[];
  /** One English sentence for logs. */
  message: string;
}

const messages = {
  'chart removed': 'The editor cannot show Word charts.',
  'comment removed':
    'This comment was not attached to any text the editor can mark.',
  'embedded-object removed':
    'This file or object inside the document was not opened.',
  'embedded-object changed':
    'This object inside the document is now a picture of it.',
  'footnote changed':
    'Footnotes are now numbered in the text and listed at the end.',
  'formula changed':
    'This formula uses something LaTeX has no word for. Its text was kept.',
  'header-footer removed':
    'A page on the web has no header or footer. This was in it.',
  'hidden-text removed': 'This text was hidden in Word.',
  'image changed':
    'The picture was in a line of text, beside it or cropped. It now stands on its own, uncropped.',
  'image-upload removed':
    'This picture is used too often to save it inside the document each time. Pass uploadImage to keep every copy.',
  'image-upload changed':
    'The picture could not be stored. It was saved inside the document instead.',
  'image removed':
    'The picture is missing from the file, or is of a kind browsers cannot show. Pictures from other places are never loaded.',
  'list-number changed':
    'The numbers of this list were written in another way. The count is the same.',
  'page-break changed': 'A page or section break is now a dividing line.',
  'paragraph-layout removed':
    'The editor spaces and indents text itself. This setting was not kept.',
  'revision changed':
    'This document had tracked changes. They were accepted, or are now suggestions.',
  'shape removed':
    'This has no text or picture to keep. It is a drawn line, arrow or empty box, or a spacer from a web page.',
  'symbol changed': 'This character of a symbol font has no known equal.',
  'table-of-contents removed':
    'The contents list was left out: the editor makes its own from the headings.',
  'text-box changed':
    'The text of this box now follows the paragraph it was in.',
} as const;

export type DocxReason = keyof typeof messages;

/** Also takes the notes of the converters this shares its parts with. */
export class DocxReport extends MigrationReport {
  private readonly all: Notes<DocxFeature>;

  constructor() {
    const all = new Notes<DocxFeature>();
    // Those converters only add to it. The list is read here.
    super({
      add: (...note) => all.add(...note),
      list: () => all.list().filter(isMigrationNote),
    });
    this.all = all;
  }

  note(reason: DocxReason, value: unknown, at: string) {
    const [feature, result] = reason.split(' ') as [
      DocxFeature,
      DocxNote['result'],
    ];
    this.all.add(feature, result, messages[reason], value, at);
  }

  everything(): DocxNote[] {
    return this.all.list();
  }
}

const isMigrationNote = (note: { feature: string }): note is MigrationNote =>
  !messageFeatures.has(note.feature);
const messageFeatures = new Set(
  Object.keys(messages).map((reason) => reason.split(' ')[0])
);
