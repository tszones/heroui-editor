import { readFileSync } from 'node:fs';

const names = {
  Command: 'Meta',
  Control: 'Control',
  Option: 'Alt',
  Alt: 'Alt',
  Shift: 'Shift',
};
const isModifier = (word) => word in names;

/** "Shift + Arrow Down" to "Shift+ArrowDown". */
function combo(words) {
  const modifiers = words.filter(isModifier).map((word) => names[word]);
  const key = words.filter((word) => !isModifier(word)).join('');
  return [...modifiers, key].join('+');
}

/** Every key a cell names: "Command Option 1 to 4" is four of them. */
export function parseKeys(cell) {
  const range = /^(.*) (\d) to (\d)$/;
  if (range.test(cell))
    return cell.split(' or ').flatMap((part) => {
      const [, start, from, to] = range.exec(part);
      return Array.from({ length: to - from + 1 }, (_, i) =>
        combo([...start.split(' '), String(Number(from) + i)])
      );
    });
  let first = [];
  return cell.split(/ \/ (?!or )| or /).map((part) => {
    const words = part.replaceAll(' + ', ' ').split(' ');
    // "Arrow Up / Down" says "Shift + Arrow" once for both.
    const isRest =
      first.includes('Arrow') && /^(Up|Down|Left|Right)$/.test(part);
    const whole = isRest ? [...first.slice(0, -1), part] : words;
    first = whole;
    return combo(whole);
  });
}

/** The rows of every table of keys on the page, with the id of their part. */
export function readShortcuts(locale = '') {
  const file = new URL(
    `../../site/docs/${locale}keyboard-shortcuts.mdx`,
    import.meta.url
  );
  const rows = [];
  let section = '';
  let columns = [];
  // Git on Windows checks the page out with CRLF.
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const heading = /^## (.*?)(?: \\\{#(.+)\})?$/.exec(line);
    if (heading)
      section =
        heading[2] ??
        heading[1]
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-');
    if (!line.startsWith('|')) columns = [];
    else if (!columns.length) columns = cells(line);
    else if (!line.startsWith('| ---'))
      rows.push({ section, columns, cells: cells(line) });
  }
  return rows;
}

const cells = (line) =>
  line
    .slice(1, -1)
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim());

const isKeyColumn = (name) => name === 'Key' || name === 'Keys';

/** The keys for an action, as the page gives them for one system. */
export function documented(section, action, isApple) {
  const row = readShortcuts().find(
    (row) => row.section === section && row.cells.includes(action)
  );
  if (!row) throw new Error(`"${action}" is not in ${section}`);
  const { columns } = row;
  const system = columns.indexOf(isApple ? 'macOS' : 'Windows / Linux');
  // Tables with one column of keys have the same ones everywhere.
  const column = system < 0 ? columns.findIndex(isKeyColumn) : system;
  return parseKeys(row.cells[column]);
}
