/** Settings of a site generator at the top of a file, such as `title: …`. */
const frontMatter =
  /^\uFEFF?(?:---[ \t]*\r?\n(?=[ \t]*(?:#|---|[\w"'][^\r\n]*:))(?:[^\r\n]*\r?\n)*?---|\+\+\+[ \t]*\r?\n(?:[^\r\n]*\r?\n)*?\+\+\+)[ \t]*(?:\r?\n|$)/;

/** What `importMarkdown` leaves out with `frontMatter: false`. Often empty. */
export const frontMatterOf = (source: string): string =>
  frontMatter.exec(source)?.[0] ?? '';
