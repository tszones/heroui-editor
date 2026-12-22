import type { LexicalEditor } from 'lexical';

/**
 * Other applications ignore this editor's classes and theme variables, so
 * whatever only those draw is written into the copied HTML itself.
 */

type ReadColor = (value: string) => string;

/** Resolves a theme color to the plain RGB that Word and LibreOffice read. */
function createColorReader(page: Document): ReadColor {
  const probe = page.createElement('span');
  // The other application most likely has a white page.
  probe.className = 'light';
  probe.dataset.theme = 'light';
  probe.hidden = true;
  const canvas = page.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  return (value) => {
    if (!context) return '';
    // An unknown variable leaves the background transparent.
    probe.style.backgroundColor = value;
    page.body.appendChild(probe);
    const color =
      page.defaultView?.getComputedStyle(probe).backgroundColor ?? '';
    probe.remove();
    if (!color || /^rgba\(.*, 0\)$/.test(color)) return '';
    context.fillStyle = 'white';
    context.fillRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const channels = context.getImageData(0, 0, 1, 1).data.slice(0, 3);
    return `#${Array.from(channels, (value) =>
      value.toString(16).padStart(2, '0')
    ).join('')}`;
  };
}

const marker = 'color-mix(in oklab, var(--warning) 30%, transparent)';

function writeColors(copy: Document, readColor: ReadColor): void {
  for (const element of copy.querySelectorAll<HTMLElement>('[style]'))
    for (const name of ['color', 'background-color']) {
      const value = element.style.getPropertyValue(name);
      const color = value.includes('var(--') ? readColor(value) : '';
      if (color) element.style.setProperty(name, color);
    }
  for (const mark of copy.querySelectorAll('mark'))
    for (const span of mark.querySelectorAll<HTMLElement>('span'))
      if (!span.style.backgroundColor)
        span.style.backgroundColor = readColor(marker);
}

/** Checkboxes are drawn with CSS, and Office drops `<input>`. */
function writeTaskStates(copy: Document): void {
  for (const item of copy.querySelectorAll('li[role="checkbox"]'))
    item.prepend(item.getAttribute('aria-checked') === 'true' ? '☑ ' : '☐ ');
}

/** LibreOffice drops an empty line made of two `<br>`. */
function writeCodeLines(copy: Document): void {
  for (const lineBreak of copy.querySelectorAll('pre br'))
    lineBreak.replaceWith('\n');
}

export function portableHtml(editor: LexicalEditor, html: string): string {
  const page = editor.getRootElement()?.ownerDocument;
  if (!page) return html;
  const copy = new DOMParser().parseFromString(html, 'text/html');
  writeColors(copy, createColorReader(page));
  writeTaskStates(copy);
  writeCodeLines(copy);
  return copy.body.innerHTML;
}
