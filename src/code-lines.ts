import { $isCodeNode, CodeNode } from '@lexical/code';
import { mergeRegister } from '@lexical/utils';
import {
  $getNodeByKey,
  type LexicalEditor,
  type NodeKey,
  setDOMUnmanaged,
} from 'lexical';
import { $renderedLook } from './block-style-dom.ts';
import {
  type CodeLineRow,
  codeLineRows,
  lineStarts,
} from './code-line-marks.ts';

interface CodeLayers {
  gutter: HTMLElement;
  bands: HTMLElement;
}

const layers = new WeakMap<HTMLElement, CodeLayers>();

function layer(code: HTMLElement, name: string): HTMLElement {
  const element = code.ownerDocument.createElement('span');
  element.contentEditable = 'false';
  element.setAttribute('aria-hidden', 'true');
  element.setAttribute(name, '');
  setDOMUnmanaged(element, { captureSelection: true });
  // Before the header, so it stays outside the children Lexical manages.
  code.insertBefore(element, code.firstChild);
  return element;
}

function ensureLayers(code: HTMLElement): CodeLayers {
  const current = layers.get(code);
  if (current?.gutter.parentElement === code) return current;
  const created = {
    gutter: layer(code, 'data-code-gutter'),
    bands: layer(code, 'data-code-bands'),
  };
  layers.set(code, created);
  return created;
}

function clearLayers(code: HTMLElement) {
  const current = layers.get(code);
  if (!current) return;
  current.gutter.remove();
  current.bands.remove();
  layers.delete(code);
  code.removeAttribute('data-code-marks');
  code.style.removeProperty('--code-digits');
}

function rowAt(container: HTMLElement, index: number): HTMLElement {
  const found = container.children[index];
  if (found instanceof HTMLElement) return found;
  return container.appendChild(container.ownerDocument.createElement('span'));
}

function trim(container: HTMLElement, length: number) {
  while (container.children.length > length)
    container.lastElementChild?.remove();
}

interface LineBox {
  top: number;
  height: number;
}

/** Line boxes in the block's own pixels, also when the page scales it. */
function measureLines(code: HTMLElement, origin: HTMLElement): LineBox[] {
  const rect = code.getBoundingClientRect();
  if (!rect.width || !code.offsetWidth) return [];
  const scale = rect.width / code.offsetWidth;
  const base = origin.getBoundingClientRect().top;
  const line = Number.parseFloat(getComputedStyle(code).lineHeight) || 24;
  const starts = lineStarts(code);
  const tops = starts.map((element) => {
    const box = element.getClientRects()[0] ?? element.getBoundingClientRect();
    return (box.top + box.height / 2 - base) / scale - line / 2;
  });
  const last = starts.at(-1)?.getClientRects();
  const end = last?.length ? last[last.length - 1] : null;
  const bottom = end
    ? (end.top + end.height / 2 - base) / scale + line / 2
    : (tops.at(-1) ?? 0) + line;
  return tops.map((top, index) => ({
    top,
    height: Math.max(line, (tops[index + 1] ?? bottom) - top),
  }));
}

function place(element: HTMLElement, { top, height }: LineBox) {
  element.style.top = `${top}px`;
  element.style.height = `${height}px`;
}

function drawLayers(code: HTMLElement, rows: CodeLineRow[]) {
  const current = layers.get(code);
  if (!current || !rows.length) return;
  const { gutter, bands } = current;
  code.style.setProperty('--code-digits', String(String(rows.length).length));
  code.setAttribute(
    'data-code-marks',
    [rows[0].number && 'number', rows.some(({ sign }) => sign) && 'sign']
      .filter(Boolean)
      .join(' ')
  );
  const boxes = measureLines(code, gutter);
  // Its own width must not count, or the block could only ever get wider.
  bands.style.width = '0';
  bands.style.width = `${code.scrollWidth}px`;
  const offset = bands.getBoundingClientRect().top;
  const shift = gutter.getBoundingClientRect().top - offset;
  let banded = 0;
  for (const [index, row] of rows.entries()) {
    const label = rowAt(gutter, index);
    label.dataset.number = row.number;
    label.dataset.sign = row.sign;
    label.dataset.tone = row.tone;
    const box = boxes[index];
    if (!box) continue;
    place(label, box);
    if (!row.tone) continue;
    const band = rowAt(bands, banded++);
    band.dataset.tone = row.tone;
    place(band, { top: box.top + shift, height: box.height });
  }
  trim(gutter, rows.length);
  trim(bands, banded);
}

function $rowsOf(editor: LexicalEditor, key: NodeKey): CodeLineRow[] {
  const node = $getNodeByKey(key);
  const rendered = node && $renderedLook(editor, node);
  if (!$isCodeNode(node) || !rendered) return [];
  const { look, style } = rendered;
  return codeLineRows(
    node.getTextContent(),
    look.options.lineNumbers === true,
    style?.block === 'code' ? style.lineMark : undefined
  );
}

/**
 * Adds or removes the layers while Lexical renders. Later, Lexical would take
 * the new elements for a foreign edit and pull focus back into the text.
 */
export function $renderCodeLayers(
  editor: LexicalEditor,
  key: NodeKey,
  code: HTMLElement
): void {
  if ($rowsOf(editor, key).length) ensureLayers(code);
  else clearLayers(code);
}

/** Draws line numbers, prompts and change marks beside and behind the code. */
export class CodeLines {
  private readonly keys = new Map<HTMLElement, NodeKey>();
  private readonly sizes: ResizeObserver | null;

  constructor(private readonly editor: LexicalEditor) {
    this.sizes =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver((entries) => {
            for (const { target } of entries)
              if (target instanceof HTMLElement) this.draw(target);
          });
  }

  keyOf(code: HTMLElement): NodeKey | undefined {
    return this.keys.get(code);
  }

  draw(code: HTMLElement) {
    const key = this.keys.get(code);
    if (!key) return;
    const { editor } = this;
    // Also runs as a listener, where another update may be waiting.
    const state = editor.getEditorState();
    const rows = state.read(() => $rowsOf(editor, key), { editor });
    if (rows.length) ensureLayers(code);
    else clearLayers(code);
    drawLayers(code, rows);
  }

  /** Redraws every block, after the styles or the fonts changed. */
  drawAll = () => {
    for (const code of this.keys.keys()) this.draw(code);
  };

  register(): () => void {
    const fonts = typeof document === 'undefined' ? null : document.fonts;
    fonts?.addEventListener('loadingdone', this.drawAll);
    return mergeRegister(
      this.editor.registerMutationListener(
        CodeNode,
        (mutations) => {
          this.forget();
          for (const [key, type] of mutations) {
            const code = this.editor.getElementByKey(key);
            if (type === 'destroyed' || !code) continue;
            this.keys.set(code, key);
            this.sizes?.observe(code);
            this.draw(code);
          }
        },
        { skipInitialization: false }
      ),
      () => {
        this.sizes?.disconnect();
        fonts?.removeEventListener('loadingdone', this.drawAll);
      }
    );
  }

  private forget() {
    for (const code of this.keys.keys()) {
      if (code.isConnected) continue;
      this.keys.delete(code);
      this.sizes?.unobserve(code);
    }
  }
}
