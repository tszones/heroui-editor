/**
 * Creates the GitHub release of every version on npm that has none yet, with
 * notes from CHANGELOG.md. Running it again changes nothing.
 *
 *   bun scripts/github-releases.ts --dry-run      show what is missing
 *   bun scripts/github-releases.ts --draft        create drafts only you can see
 *   bun scripts/github-releases.ts --history DIR  read commits from another clone
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { changelogReleases } from '../site/lib/changelog.ts';
import { type Commit, type Published, planReleases } from './release-notes.ts';
import { runTool } from './run-bun.ts';

const root = join(import.meta.dirname, '..');
const name = 'heroui-editor';
const repository = 'tszones/heroui-editor';

const { values: options } = parseArgs({
  options: {
    'dry-run': { type: 'boolean', default: false },
    draft: { type: 'boolean', default: false },
    history: { type: 'string', default: root },
  },
});

/** Every commit with the package version it holds, newest first. */
async function readCommits(directory: string): Promise<Commit[]> {
  const git = (...args: string[]) => runTool('git', '-C', directory, ...args);
  const changes = new Set(
    (await git('log', '--format=%H', '--', 'package.json')).split('\n')
  );
  const lines = (await git('log', '--first-parent', '--format=%H %ct'))
    .trim()
    .split('\n');
  const commits: Commit[] = [];
  let version: string | undefined;
  for (const line of lines.reverse()) {
    const [sha, time] = line.split(' ');
    if (changes.has(sha)) {
      const manifest = await git('show', `${sha}:package.json`);
      version = (JSON.parse(manifest) as { version?: string }).version;
    }
    commits.push({ sha, time: Number(time), version });
  }
  return commits.reverse();
}

/** Tags of the releases that are there, drafts included. */
async function existingTags(): Promise<Set<string>> {
  const path = `repos/${repository}/releases?per_page=100`;
  const tags = await runTool(
    'gh',
    'api',
    '--paginate',
    path,
    '--jq',
    '.[].tag_name'
  );
  return new Set(tags.trim().split('\n'));
}

const response = await fetch(`https://registry.npmjs.org/${name}`);
if (!response.ok) throw new Error(`npm answered ${response.status}`);

const { releases, problems } = planReleases({
  name,
  published: (await response.json()) as Published,
  changelog: changelogReleases(
    readFileSync(join(root, 'CHANGELOG.md'), 'utf8')
  ),
  commits: await readCommits(options.history),
  existing: await existingTags(),
});

for (const { tag, version, notes, target, latest } of releases) {
  process.stdout.write(
    `${tag} at ${target.slice(0, 9)}${latest ? ', latest' : ''}\n`
  );
  if (options['dry-run']) {
    process.stdout.write(`\n${notes}\n`);
    continue;
  }
  // GitHub may list a release a few seconds after it was created. A second run
  // in that time is refused, because the tag is there.
  await runTool(
    'gh',
    ...['release', 'create', tag, '--repo', repository, '--target', target],
    ...['--title', `HeroUI Editor ${version}`, '--notes', notes],
    `--latest=${latest}`,
    ...(options.draft ? ['--draft'] : [])
  ).catch((error: Error) => {
    if (!error.message.includes('tag_name already exists')) throw error;
    process.stdout.write(`${tag} is there already\n`);
  });
}
if (releases.length + problems.length === 0)
  process.stdout.write('Every version has its release\n');
for (const problem of problems)
  process.stdout.write(`${process.env.CI ? '::warning::' : ''}${problem}\n`);
