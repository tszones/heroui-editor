import { CheckListExtension, ListExtension } from '@lexical/list';
import { registerMarkdownShortcuts } from '@lexical/markdown';
import { mergeRegister } from '@lexical/utils';
import { defineExtension } from 'lexical';
import {
  listNumberingExport,
  registerListNumbering,
} from './list-numbering.ts';
import { letteredListRule } from './list-numbering-rule.ts';

/** Lexical lists, plus number styles and lists that continue another one. */
export const numberedListExtension = defineExtension({
  name: '@heroui-editor/lists',
  dependencies: [ListExtension, CheckListExtension],
  html: { export: listNumberingExport },
  register: (editor) =>
    mergeRegister(
      registerListNumbering(editor),
      registerMarkdownShortcuts(editor, [letteredListRule])
    ),
});
