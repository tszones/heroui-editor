import type { DocxContext } from './context.ts';
import { readParagraphLook, readRunLook } from './looks.ts';
import { isPlainStyle } from './paragraph.ts';
import type { ResolvedStyle } from './styles.ts';
import { isMonospaced } from './symbols.ts';
import { child, plainText, valueOf, type XmlElement } from './xml.ts';

/** The size and font most of the text has. Everything else is an exception. */
export function measureBody(
  body: XmlElement,
  { styles }: Pick<DocxContext, 'styles'>
): Pick<DocxContext, 'bodySize' | 'bodyIsMonospaced'> {
  const sizes = new Map<number, number>();
  let all = 0;
  let monospaced = 0;
  const visit = (element: XmlElement, style: ResolvedStyle) => {
    for (const item of element.children) {
      if (item.name === 'w:p') {
        const properties = child(item, 'w:pPr');
        const own = styles.paragraph(valueOf(properties, 'w:pStyle'));
        const look = { ...own.paragraph, ...readParagraphLook(properties) };
        if (!isPlainStyle(own, look)) visit(item, own);
        continue;
      }
      if (item.name !== 'w:r') {
        visit(item, style);
        continue;
      }
      const words = plainText(item).length;
      if (!words) continue;
      const run = { ...style.run, ...readRunLook(child(item, 'w:rPr')) };
      const size = run.size ?? 20;
      sizes.set(size, (sizes.get(size) ?? 0) + words);
      all += words;
      if (isMonospaced(run.font)) monospaced += words;
    }
  };
  visit(body, styles.paragraph(undefined));
  const [usual] = [...sizes].sort((a, b) => b[1] - a[1]);
  return {
    bodySize: usual?.[0] ?? 20,
    bodyIsMonospaced: monospaced > all * 0.6 && all > 400,
  };
}
