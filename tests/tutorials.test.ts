import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { locales, localizePath } from '../site/i18n/config.ts';
import { agentFiles, siteOrigin } from '../site/lib/agent-content.ts';
import { tutorialPages } from '../site/lib/doc-catalog-tutorials.ts';
import { namePagesInErrors } from '../site/lib/recipe-errors.ts';
import {
  docSource,
  fileName,
  filesOnPage,
  recipeFile,
  recipeProjectFiles,
  type TutorialProject,
} from '../site/lib/recipe-files.ts';

const projects = {
  'build-a-blog': 'blog',
  'review-a-document': 'review',
  'edit-a-word-file': 'word',
} satisfies Record<(typeof tutorialPages)[number]['slug'], TutorialProject>;

/** What `create-next-app` and `create-vite` make, or `.mdx` pages leave out. */
const fromStarter: Record<TutorialProject, string[]> = {
  blog: ['next.config.mjs', 'package.json', 'tsconfig.json'],
  review: ['next.config.mjs', 'package.json', 'tsconfig.json'],
  word: ['package.json', 'tsconfig.json'],
};

describe.each(tutorialPages.map(({ slug }) => slug))('%s', (slug) => {
  const project = projects[slug];

  test.each([...locales])('has every file of its project (%s)', (locale) => {
    const shown = filesOnPage(locale, slug);
    const expected = recipeProjectFiles(project).filter(
      (id) => !fromStarter[project].includes(fileName(id))
    );
    // Once each, and nothing from the project of another tutorial.
    expect(shown.toSorted()).toEqual(expected);
    expect(shown).toEqual(filesOnPage('en', slug));
  });

  test.each([...locales])('has no code of its own (%s)', (locale) => {
    const page = docSource(locale, slug);
    for (const fence of page.match(/^```\w+/gm) ?? [])
      expect(fence).toBe('```bash');
    const commands = (text: string) => text.match(/^```bash[\s\S]*?^```/gm);
    expect(commands(page)).toEqual(commands(docSource('en', slug)));
  });

  test('gives assistants the same files', () => {
    const published = agentFiles(siteOrigin());
    for (const locale of locales) {
      const text = published.get(localizePath(locale, `/docs/${slug}.md`));
      for (const id of filesOnPage(locale, slug)) {
        expect(text).toContain(`\`${fileName(id)}\``);
        expect(text).toContain(readFileSync(recipeFile(id), 'utf8').trim());
      }
    }
  });

  test('imports work without a path alias', () => {
    for (const id of recipeProjectFiles(project))
      expect(readFileSync(recipeFile(id), 'utf8')).not.toMatch(/'@\//);
  });
});

test('a type error in a tutorial names its page', () => {
  const error =
    "examples/tutorials/review/lib/document.ts(8,3): error TS2305: Module has no exported member 'X'.";
  expect(namePagesInErrors(error)).toBe(
    `${error}\n  Shown on /docs/review-a-document`
  );
});
