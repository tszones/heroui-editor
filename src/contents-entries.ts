/** One line of a table of contents. */
export interface ContentsEntry {
  /** The `id` of the heading on the page. */
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
  /** How many headings of the list it stands under, from 0. */
  depth: number;
  /** Its place in the document: `2`, `2.1`. */
  number: string;
}

type Heading = Pick<ContentsEntry, 'level' | 'text'> & { id?: string };

/** A single first-level heading at the top is the title, not a section. */
const withoutTitle = <Entry extends Heading>(
  headings: readonly Entry[]
): readonly Entry[] =>
  headings.length > 1 &&
  headings[0].level === 1 &&
  headings.filter(({ level }) => level === 1).length === 1
    ? headings.slice(1)
    : headings;

/**
 * Depth and number of each heading. They follow from the headings above and not
 * from the level alone, so a skipped level leaves no hole.
 */
export function contentsEntries<Entry extends Heading>(
  headings: readonly Entry[]
): (Entry & ContentsEntry)[] {
  const open: { level: number; count: number }[] = [];
  const written = headings.flatMap((heading) =>
    heading.id && heading.text ? [{ ...heading, id: heading.id }] : []
  );
  return withoutTitle(written).map((heading) => {
    let last: number | undefined;
    while (open.length > 0 && open[open.length - 1].level > heading.level)
      last = open.pop()?.count;
    const current = open.at(-1);
    if (current?.level === heading.level) current.count += 1;
    // `###` and then `##` under the same parent count on.
    else open.push({ level: heading.level, count: (last ?? 0) + 1 });
    return {
      ...heading,
      depth: open.length - 1,
      number: open.map(({ count }) => count).join('.'),
    };
  });
}
