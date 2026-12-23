import { apiPageNames, apiPages } from './api-pages.ts';
import { recipePages, recipesFolder, tutorialsFolder } from './recipe-files.ts';

const recipeError = new RegExp(`^${recipesFolder}/(.+)\\(\\d+,\\d+\\): error `);
const tutorialError = new RegExp(
  `^${tutorialsFolder}/(\\w+)/(.+)\\(\\d+,\\d+\\): error `
);
const apiError = /^site\/api\/examples\/(.+)\.tsx?\(\d+,\d+\): error /;

function apiPagesOf(example: string | undefined): string[] {
  return apiPageNames
    .filter((page) => apiPages[page].some((file) => file === example))
    .map((page) => `/docs/${page}`);
}

/** Adds the guide that shows the file, because that is the page to fix. */
export function namePagesInErrors(output: string): string {
  const recipes = recipePages();
  return output
    .split('\n')
    .flatMap((line) => {
      const [, project, file] = line.match(tutorialError) ?? [];
      const shownOn =
        recipes.get(line.match(recipeError)?.[1] ?? `${project}:${file}`) ??
        apiPagesOf(line.match(apiError)?.[1]);
      return shownOn.length > 0
        ? [line, `  Shown on ${shownOn.join(', ')}`]
        : [line];
    })
    .join('\n');
}
