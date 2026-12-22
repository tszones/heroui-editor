import { parseCss } from './css.ts';

export type StyleRole = 'tailwind' | 'heroui' | 'editor';
const paths: Record<StyleRole, string> = {
  tailwind: 'tailwindcss',
  heroui: '@heroui/styles',
  editor: 'heroui-editor/styles.css',
};
const order: StyleRole[] = ['tailwind', 'heroui', 'editor'];

/**
 * The same stylesheet with the three imports complete and in order. The lines
 * trade places among themselves; every other character stays where it is.
 */
export function withStyleImports(css: string) {
  const { imports } = parseCss(css);
  const present = order.flatMap((role) => {
    const found = imports.find(({ path }) => path === paths[role]);
    if (!found) return [];
    const comment = css.slice(found.end).match(/^[ \t]*\/\*[^\n]*?\*\//);
    return [
      {
        role,
        start: found.start,
        end: found.end + (comment?.[0].length ?? 0),
      },
    ];
  });
  const slots = [...present].sort((a, b) => a.start - b.start);
  let text = css;
  for (const [index, slot] of [...slots.entries()].reverse()) {
    const wanted = present[index];
    if (wanted)
      text =
        text.slice(0, slot.start) +
        css.slice(wanted.start, wanted.end) +
        text.slice(slot.end);
  }
  return withMissing(text);
}

function withMissing(css: string) {
  let text = css;
  for (const [index, role] of order.entries()) {
    const { imports } = parseCss(text);
    const at = (wanted: StyleRole) =>
      imports.find(({ path }) => path === paths[wanted]);
    if (at(role)) continue;
    const line = `@import "${paths[role]}";`;
    const newline = text.includes('\r\n') ? '\r\n' : '\n';
    const before = order.slice(0, index).reverse().map(at).find(Boolean);
    const after = order
      .slice(index + 1)
      .map(at)
      .find(Boolean);
    if (before) {
      const rest = text.slice(before.end).match(/^[ \t]*\/\*[^\n]*?\*\//);
      const end = before.end + (rest?.[0].length ?? 0);
      text = `${text.slice(0, end)}${newline}${line}${text.slice(end)}`;
    } else {
      const start = after?.start ?? firstPlace(text);
      text = `${text.slice(0, start)}${line}${newline}${text.slice(start)}`;
    }
  }
  return text;
}

/** `@charset` has to stay the first statement, and imports stay together. */
function firstPlace(css: string) {
  const { imports, statements } = parseCss(css);
  const charset = statements.find(({ text }) => /^@charset\b/i.test(text));
  const last = imports.at(-1) ?? charset;
  if (!last) return 0;
  const newline = css.indexOf('\n', last.end);
  return newline < 0 ? css.length : newline + 1;
}
