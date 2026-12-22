import {
  ClipboardImportExtension,
  type ImportMimeTypeFunction,
} from '@lexical/clipboard';
import { $isCodeNode } from '@lexical/code';
import { $generateNodesFromDOM } from '@lexical/html';
import {
  $findMatchingParent,
  $getEditor,
  $isRangeSelection,
  type BaseSelection,
  configExtension,
} from 'lexical';
import { $normalizeTables } from './html-tables.ts';
import { $importCallouts } from './paste-callouts.ts';
import { importCode, importMonospace, readCode } from './paste-code.ts';
import { importColors } from './paste-colors.ts';
import { importImages } from './paste-images.ts';
import { $insertPastedNodes } from './paste-insert.ts';
import { importTaskLists, importTypedLists } from './paste-lists.ts';
import { importMarks } from './paste-marks.ts';
import { $cleanPastedNodes } from './paste-nodes.ts';
import { importOffice, isOfficeHtml } from './paste-office.ts';
import { restoreLocalImages } from './paste-rtf.ts';
import { importSpaces } from './paste-spaces.ts';
import { importYuque } from './paste-yuque.ts';

const isGoogleDocsHtml = (html: string) => html.includes('docs-internal-guid');

/**
 * Turns the markup of other applications into the tags Lexical reads. Nodes
 * registered by the host keep using their own `importDOM`.
 */
function $importSources(document: Document, html: string, rtf: string): void {
  for (const element of document.body.querySelectorAll('noscript, template'))
    element.remove();
  if (isOfficeHtml(html)) importOffice(document);
  importYuque(document);
  $importCallouts(document);
  importTypedLists(document);
  importTaskLists(document);
  importCode(document);
  if (isOfficeHtml(html) || isGoogleDocsHtml(html)) importMonospace(document);
  importColors(document);
  restoreLocalImages(document, rtf);
  importImages(document);
  importMarks(document);
  $normalizeTables(document);
}

/** Code has no formats, so take the text and keep its line breaks. */
function $insertIntoCode(
  selection: BaseSelection,
  document: Document,
  plain: string
): boolean {
  if (
    !$isRangeSelection(selection) ||
    !$findMatchingParent(selection.anchor.getNode(), $isCodeNode)
  )
    return false;
  selection.insertRawText(plain || readCode(document.body));
  return true;
}

const $importHtml: ImportMimeTypeFunction = (html, selection, $next, data) => {
  try {
    const editor = $getEditor();
    const document = new DOMParser().parseFromString(html, 'text/html');
    importSpaces(document);
    if ($insertIntoCode(selection, document, data.getData('text/plain')))
      return true;
    $importSources(document, html, data.getData('text/rtf'));
    const nodes = $cleanPastedNodes($generateNodesFromDOM(editor, document));
    if (nodes.length === 0) return $next();
    $insertPastedNodes(editor, selection, nodes);
    return true;
  } catch (error) {
    // Pasting without the cleanup is better than losing the content.
    console.error(error);
    return $next();
  }
};

/** Also handles HTML dropped from another window. */
export const pasteHtmlExtension = configExtension(ClipboardImportExtension, {
  $importMimeType: { 'text/html': [$importHtml] },
});
