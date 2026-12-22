import { CheckListExtension, ListExtension } from '@lexical/list';
import { defineExtension } from 'lexical';
import {
  listNumberingExport,
  registerListNumbering,
} from './list-numbering.ts';

/** Lexical lists, plus number styles and lists that continue another one. */
export const numberedListExtension = defineExtension({
  name: '@heroui-editor/lists',
  dependencies: [ListExtension, CheckListExtension],
  html: { export: listNumberingExport },
  register: registerListNumbering,
});
