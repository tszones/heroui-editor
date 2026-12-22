/** Reads CHANGELOG.md for the page on the site and the notes on GitHub. */

export type ChangelogUnit = {
  kind: 'version' | 'section' | 'item' | 'text';
  /** One line, however the source wraps it. */
  text: string;
};

export type ChangelogRelease = {
  version: string;
  /** What you notice first: everything above the first section. */
  highlights: ChangelogUnit[];
  /** The full list, starting with its first section. */
  details: ChangelogUnit[];
};

function unitFrom(line: string): ChangelogUnit {
  const heading = line.match(/^(#{2,3}) (.+)$/);
  if (heading)
    return {
      kind: heading[1] === '##' ? 'version' : 'section',
      text: heading[2].trim(),
    };
  if (line.startsWith('- ')) return { kind: 'item', text: line.slice(2) };
  return { kind: 'text', text: line };
}

/** Headings, entries and paragraphs in reading order, without the title. */
export function changelogUnits(source: string): ChangelogUnit[] {
  const units: ChangelogUnit[] = [];
  let open: ChangelogUnit | undefined;
  for (const raw of source.split('\n')) {
    const line = raw.trim();
    if (!line || /^# /.test(raw)) {
      open = undefined;
      continue;
    }
    if (/^\s+(?:[-*+]|\d+\.) /.test(raw) || /^(?:```|\||>|[*+] )/.test(line))
      throw new Error(
        `CHANGELOG.md: use headings, "- " entries and text only: ${line}`
      );
    if (open && !/^(?:#{2,3}|-) /.test(raw)) {
      open.text += ` ${line}`;
      continue;
    }
    const unit = unitFrom(line);
    units.push(unit);
    open = unit.kind === 'item' || unit.kind === 'text' ? unit : undefined;
  }
  return units;
}

/** The heading for changes that wait for a version number. */
const unreleased = 'Unreleased';

/** The entries of numbered versions only: what npm has or is about to get. */
export function releasedUnits(
  units: readonly ChangelogUnit[]
): ChangelogUnit[] {
  let skipping = false;
  return units.filter(({ kind, text }) => {
    if (kind === 'version') skipping = text === unreleased;
    return !skipping;
  });
}

export function changelogReleases(source: string): ChangelogRelease[] {
  const releases: ChangelogRelease[] = [];
  for (const unit of releasedUnits(changelogUnits(source))) {
    const release = releases.at(-1);
    if (unit.kind === 'version') {
      if (!/^\d+\.\d+\.\d+$/.test(unit.text))
        throw new Error(`CHANGELOG.md: "${unit.text}" is not a version`);
      releases.push({ version: unit.text, highlights: [], details: [] });
    } else if (!release) {
      throw new Error(`CHANGELOG.md: no version above "${unit.text}"`);
    } else if (unit.kind === 'section' || release.details.length > 0) {
      release.details.push(unit);
    } else {
      release.highlights.push(unit);
    }
  }
  return releases;
}

/** Markdown with one line per entry. */
export function changelogMarkdown(units: readonly ChangelogUnit[]): string {
  let output = '';
  let previous: ChangelogUnit['kind'] | undefined;
  for (const { kind, text } of units) {
    if (previous)
      output += kind === 'item' && previous === 'item' ? '\n' : '\n\n';
    if (kind === 'version') output += '## ';
    if (kind === 'section') output += '### ';
    if (kind === 'item') output += '- ';
    output += text;
    previous = kind;
  }
  return output;
}
