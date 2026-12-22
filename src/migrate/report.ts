/** What a note is about. The names are stable, so scripts can filter on them. */
export type MigrationFeature =
  | 'block-format'
  | 'color'
  | 'embed'
  | 'font'
  | 'font-size'
  | 'frame'
  | 'image'
  | 'link'
  | 'media-layout'
  | 'table-layout'
  | 'text-format'
  | 'video';

export interface MigrationNote {
  feature: MigrationFeature;
  /**
   * `removed`: not in the new document. `changed`: still there, in another form.
   */
  result: 'removed' | 'changed';
  /** The original value, complete, so nothing is lost even when it is removed. */
  value: unknown;
  /** Where it was in the old document, once per occurrence. */
  at: string[];
  /** One English sentence for logs. */
  message: string;
}

const messages = {
  'block-format changed':
    'This block cannot be inside a list item or a quote. It now follows it.',
  'block-format removed':
    'The editor has no matching block format. The text was kept.',
  'color changed':
    'The color is now one from the theme, or moved from the block to its text.',
  'color removed': 'This is not a color the editor can use.',
  'embed changed': 'This custom embed is now plain text or a link.',
  'embed removed': 'The editor has no block for this embed.',
  'font removed': 'This is not a font name the editor can use.',
  'font-size removed': 'This is not a font size the editor can use.',
  'frame changed':
    'The callout, columns or section was kept. Its own icon, label or widths were not.',
  'image removed':
    'The address is not http(s), an absolute path or an embedded PNG, GIF, JPEG, WebP or AVIF file.',
  'link changed': 'The address had no https://, so it was added.',
  'link removed': 'The address is not allowed in a link. The text was kept.',
  'media-layout removed':
    'The image or video was kept. Its size, position or link was not.',
  'table-layout changed':
    'A cell was wider or taller than its table. It now ends at the edge.',
  'table-layout removed':
    'The table was kept. This part of its layout was not.',
  'text-format removed':
    'The editor has no matching text format. The text was kept.',
  'video changed':
    'This video is now a link, or lost its start time or playlist.',
  'video removed': 'The address of this video is not allowed.',
} as const;

/** What happened, such as `color removed`. Every one has its own sentence. */
export type MigrationReason = keyof typeof messages;

export class MigrationReport {
  private notes = new Map<string, MigrationNote>();

  add(reason: MigrationReason, value: unknown, at: string) {
    const key = JSON.stringify([reason, value]);
    const note = this.notes.get(key);
    if (note) {
      if (note.at.at(-1) !== at) note.at.push(at);
      return;
    }
    const [feature, result] = reason.split(' ') as [
      MigrationFeature,
      MigrationNote['result'],
    ];
    this.notes.set(key, {
      feature,
      result,
      value,
      at: [at],
      message: messages[reason],
    });
  }

  list(): MigrationNote[] {
    return [...this.notes.values()];
  }
}
