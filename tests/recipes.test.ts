import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { locales, localizePath } from '../site/i18n/config.ts';
import { agentFiles, siteOrigin } from '../site/lib/agent-content.ts';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { namePagesInErrors } from '../site/lib/recipe-errors.ts';
import {
  docSource,
  filesOnPage,
  recipeFile,
  recipePages,
  recipeProjectFiles,
} from '../site/lib/recipe-files.ts';

const recipes = docCatalog.filter(({ group }) => group === 'Recipes');

/** Files the recipe app needs to start, which every Next.js project has. */
const projectSetup = [
  'app/globals.css',
  'app/layout.tsx',
  'app/page.tsx',
  'next.config.mjs',
  'package.json',
  'postcss.config.mjs',
  'tsconfig.json',
];

describe('recipes', () => {
  test('every file of the recipe project is on a page', () => {
    const shown = recipePages();
    const missing = recipeProjectFiles().filter(
      (path) => !shown.has(path) && !projectSetup.includes(path)
    );
    expect(missing).toEqual([]);
  });

  test.each(
    recipes.map(({ slug }) => slug)
  )('%s shows real files, in both languages', (slug) => {
    const files = filesOnPage('en', slug);
    expect(files.length).toBeGreaterThan(0);
    for (const locale of locales) {
      expect(filesOnPage(locale, slug)).toEqual(files);
      // Code typed into the page would not be compiled by any check.
      const fences = docSource(locale, slug).match(/^```\w+/gm) ?? [];
      for (const fence of fences) expect(fence).toBe('```bash');
    }
  });

  test('assistants get the same files as the page', () => {
    const published = agentFiles(siteOrigin());
    for (const locale of locales)
      for (const { slug } of recipes) {
        const text = published.get(localizePath(locale, `/docs/${slug}.md`));
        for (const path of filesOnPage(locale, slug)) {
          expect(text).toContain(`\`${path}\``);
          expect(text).toContain(readFileSync(recipeFile(path), 'utf8').trim());
        }
      }
  });

  test('a page cannot show a file outside the recipe project', () => {
    for (const path of [
      '../../package.json',
      '../../src/index.ts',
      'app/../lib/db.ts',
      '/etc/hosts',
    ])
      expect(() => recipeFile(path)).toThrow();
  });

  test('a type error in a recipe names the page that shows it', () => {
    const inRecipe =
      "examples/recipes/components/ai-editor.tsx(8,3): error TS2305: Module has no exported member 'proposeEdits'.";
    const elsewhere = 'src/editor.tsx(1,1): error TS1005: Expected.';
    expect(namePagesInErrors(`${inRecipe}\n${elsewhere}`)).toBe(
      `${inRecipe}\n  Shown on /docs/connect-your-ai\n${elsewhere}`
    );
    const inExample =
      "site/api/examples/block-parts.tsx(8,3): error TS2305: Module has no exported member 'gridTable'.";
    expect(namePagesInErrors(inExample)).toBe(
      `${inExample}\n  Shown on /docs/api-block-styles`
    );
  });

  test('imports work without a path alias', () => {
    for (const path of recipeProjectFiles())
      expect(readFileSync(recipeFile(path), 'utf8')).not.toMatch(/'@\//);
  });
});
