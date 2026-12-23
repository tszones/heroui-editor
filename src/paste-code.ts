import { codeLanguageValue } from './code-languages.ts';
import { copyLook, nextSiblingElement } from './paste-dom.ts';

const blockTags = new Set(['DIV', 'P', 'LI', 'SECTION', 'TR']);

function startsLine(element: HTMLElement): boolean {
  const { display } = element.style;
  return display
    ? !display.startsWith('inline')
    : blockTags.has(element.tagName);
}

/** Reads code as it was displayed: one line per `br` or block element. */
export function readCode(root: Element): string {
  let text = '';
  let ended = false;
  const add = (value: string) => {
    if (ended && value) text += '\n';
    if (value) ended = false;
    text += value;
  };
  const visit = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      add(node.textContent ?? '');
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node as HTMLElement;
    if (element.tagName === 'BUTTON') return;
    if (element.tagName === 'BR') {
      add('\n');
      return;
    }
    const block = element !== root && startsLine(element);
    if (block && text && !text.endsWith('\n')) ended = true;
    for (const child of element.childNodes) visit(child);
    if (block && text && !text.endsWith('\n')) ended = true;
  };
  visit(root);
  return text.replaceAll('\r', '').replace(/\n$/, '');
}

const languageAttributes = [
  'data-language',
  'data-lang',
  'data-lark-language',
  'data-code-language',
];

function readLanguage(block: Element): string | null {
  const around = [block.parentElement, block.parentElement?.parentElement];
  for (const element of [block, ...block.querySelectorAll('code'), ...around]) {
    if (!element) continue;
    const name =
      languageAttributes
        .map((attribute) => element.getAttribute(attribute))
        .find(Boolean) ??
      element.className.match(
        /(?:^|\s)(?:language|lang|highlight-source)-([\w#+-]+)/
      )?.[1];
    if (name) return codeLanguageValue(name);
  }
  return null;
}

/**
 * Code blocks read `data-language`. Most HTML has a `language-*` class on a
 * `code` inside, which Lexical would read as a second block in the first one.
 */
export function labelCode(document: Document): void {
  for (const block of document.body.querySelectorAll('pre')) {
    const language = readLanguage(block);
    if (language && !block.hasAttribute('data-language'))
      block.setAttribute('data-language', language);
    for (const code of block.querySelectorAll('code'))
      code.replaceWith(...code.childNodes);
  }
}

export function replaceWithCode(
  block: Element,
  text: string,
  language: string | null = null
): HTMLElement {
  const pre = block.ownerDocument.createElement('pre');
  if (language) pre.setAttribute('data-language', language);
  pre.textContent = text;
  copyLook(block, pre);
  block.replaceWith(pre);
  return pre;
}

/** VS Code and Monaco copy one styled wrapper with a `div` for every line. */
function isEditorCopy(element: HTMLElement): boolean {
  return (
    element.style.whiteSpace.startsWith('pre') &&
    /mono|consolas|menlo|courier/i.test(element.style.fontFamily) &&
    element.querySelector(':scope > div, :scope > br') !== null
  );
}

export function importCode(document: Document): void {
  const { body } = document;
  // WeChat puts the line numbers in a list of empty items before the code.
  for (const element of body.querySelectorAll('.code-snippet__line-index'))
    element.remove();
  for (const element of body.querySelectorAll<HTMLElement>(
    'pre, .cm-content, body > div'
  )) {
    if (!element.isConnected) continue;
    if (
      element.matches('body > div:not(.cm-content)') &&
      !isEditorCopy(element)
    )
      continue;
    replaceWithCode(element, readCode(element), readLanguage(element));
  }
}

const monospace =
  /^["'\s]*(?:.*\bmono\b|.*\bcode\b|consolas|courier|menlo|monaco|monospace|inconsolata|lucida console)/i;

function isMonospace(text: Text, block: Element): boolean {
  let element = text.parentElement;
  while (element) {
    const family = element.style.fontFamily || element.getAttribute('face');
    if (family) return monospace.test(family.split(',')[0]);
    if (element === block) break;
    element = element.parentElement;
  }
  return false;
}

function readTexts(block: Element): Text[] {
  const walker = block.ownerDocument.createTreeWalker(
    block,
    NodeFilter.SHOW_TEXT
  );
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  return texts;
}

/** Line breaks in the markup are spaces, and Word indents with both kinds. */
function readDocumentCode(block: Element): string {
  for (const text of readTexts(block))
    text.data = text.data.replace(/[\r\n]+/g, ' ').replaceAll('\u00a0', ' ');
  return readCode(block);
}

/**
 * Word processors have no code block, so people switch the font. Whole
 * paragraphs become one block and words inside a sentence become inline code.
 */
export function importMonospace(document: Document): void {
  let previous: HTMLElement | null = null;
  for (const block of document.body.querySelectorAll('p, li, td')) {
    const texts = readTexts(block).filter((text) => text.data.trim());
    const matches = texts.filter((text) => isMonospace(text, block));
    if (matches.length === 0) continue;
    if (block.tagName !== 'P' || block.closest('li, td, th')) {
      if (matches.length === texts.length) continue;
    } else if (matches.length === texts.length) {
      // Code holds no pictures.
      if (block.querySelector('img')) continue;
      const code = readDocumentCode(block);
      if (previous && nextSiblingElement(previous) === block) {
        previous.textContent = `${previous.textContent}\n${code}`;
        block.remove();
      } else previous = replaceWithCode(block, code);
      continue;
    }
    for (const text of matches) {
      const code = document.createElement('code');
      text.replaceWith(code);
      code.appendChild(text);
    }
  }
}
