import {
  fromBlockNote,
  fromDraft,
  fromEditorJs,
  fromQuill,
  fromSlate,
  fromTiptap,
  type MigrationResult,
} from 'heroui-editor/migrate';
import type { Locale } from '../../i18n/config.ts';
import { blocknoteSample } from './blocknote-sample.ts';
import { draftSample } from './draft-sample.ts';
import { editorjsSample } from './editorjs-sample.ts';
import { quillSample, sampleText } from './samples.ts';
import { slateSample } from './slate-sample.ts';
import { tiptapSample } from './tiptap-sample.ts';

type Source = {
  convert: (json: string) => MigrationResult;
  sample: (locale: Locale) => unknown;
};

/** The formats the page tool reads. Each has a page at /docs/migrate-<name>. */
export const migrationSources = {
  quill: {
    convert: (json) => fromQuill(json),
    sample: (locale) => quillSample(sampleText[locale]),
  },
  tiptap: {
    convert: (json) => fromTiptap(json),
    sample: (locale) => tiptapSample(sampleText[locale]),
  },
  blocknote: {
    convert: (json) => fromBlockNote(json),
    sample: (locale) => blocknoteSample(sampleText[locale]),
  },
  editorjs: {
    convert: (json) => fromEditorJs(json),
    sample: (locale) => editorjsSample(sampleText[locale]),
  },
  slate: {
    convert: (json) => fromSlate(json),
    sample: (locale) => slateSample(sampleText[locale]),
  },
  draft: {
    convert: (json) => fromDraft(json),
    sample: (locale) => draftSample(sampleText[locale]),
  },
} satisfies Record<string, Source>;

export type MigrationSource = keyof typeof migrationSources;
