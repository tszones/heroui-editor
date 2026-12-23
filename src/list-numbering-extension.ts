import { defineExtension } from 'lexical';
import {
  listNumberingExport,
  registerListNumbering,
} from './list-numbering.ts';
import { checkListExtension, listExtension } from './plain-lists.ts';

/** Lexical lists, plus number styles and lists that continue another one. */
export const numberedListExtension = defineExtension({
  name: '@heroui-editor/lists',
  dependencies: [listExtension, checkListExtension],
  html: { export: listNumberingExport },
  register: registerListNumbering,
});
