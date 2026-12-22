/** Decides which versions still need a GitHub release and what it says. */
import {
  type ChangelogRelease,
  changelogMarkdown,
} from '../site/lib/changelog.ts';

/** The parts of the npm registry answer that matter here. */
export type Published = {
  versions: Record<string, { deprecated?: string }>;
  time: Record<string, string>;
};

export type Commit = { sha: string; time: number; version?: string };

const byVersion = (left: string, right: string) =>
  left.localeCompare(right, 'en', { numeric: true });

/** Versions on npm that people can still use, oldest first. */
export function usableVersions({ versions }: Published): string[] {
  return Object.keys(versions)
    .filter(
      (version) =>
        /^\d+\.\d+\.\d+$/.test(version) && !versions[version].deprecated
    )
    .sort(byVersion);
}

/**
 * The commit a version was published from: the newest one before npm got it.
 * `commits` starts with the newest.
 */
export function publishedCommit(
  commits: readonly Commit[],
  version: string,
  publishedAt: string
): string | undefined {
  const time = Date.parse(publishedAt) / 1000;
  const newest = commits.find((commit) => commit.time <= time);
  if (newest?.version === version) return newest.sha;
  // The public repository was updated after npm.
  return commits.findLast((commit) => commit.version === version)?.sha;
}

/** What you notice first, how to get it, and the full list folded away. */
export function releaseNotes(name: string, release: ChangelogRelease): string {
  const { version, highlights, details } = release;
  const parts = [
    changelogMarkdown(highlights.length ? highlights : details),
    `\`\`\`bash\nnpm install ${name}@${version}\n\`\`\``,
  ];
  if (highlights.length && details.length)
    parts.push(
      `<details>\n<summary>All changes</summary>\n\n${changelogMarkdown(details)}\n\n</details>`
    );
  return `${parts.join('\n\n')}\n`;
}

export type PlannedRelease = {
  tag: string;
  version: string;
  notes: string;
  target: string;
  latest: boolean;
};

export function planReleases(options: {
  name: string;
  published: Published;
  changelog: readonly ChangelogRelease[];
  commits: readonly Commit[];
  /** Tags of the releases that are there, drafts included. */
  existing: ReadonlySet<string>;
}): { releases: PlannedRelease[]; problems: string[] } {
  const { name, published, changelog, commits, existing } = options;
  const usable = usableVersions(published);
  const releases: PlannedRelease[] = [];
  const problems: string[] = [];
  for (const version of usable) {
    const tag = `v${version}`;
    if (existing.has(tag)) continue;
    const release = changelog.find((entry) => entry.version === version);
    const target = publishedCommit(commits, version, published.time[version]);
    if (!release) problems.push(`CHANGELOG.md has nothing about ${version}`);
    else if (!target) problems.push(`No commit has version ${version}`);
    else
      releases.push({
        tag,
        version,
        notes: releaseNotes(name, release),
        target,
        latest: version === usable.at(-1),
      });
  }
  return { releases, problems };
}
