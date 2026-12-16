import { type DocPage, docPages } from './doc-pages.ts';

export function getDocPage(slug: string | undefined): DocPage | undefined {
  return docPages.find((page) => page.slug === slug);
}

export function getDocNeighbours(slug: string): {
  previous?: DocPage;
  next?: DocPage;
} {
  const index = docPages.findIndex((page) => page.slug === slug);
  if (index === -1) return {};
  return { previous: docPages[index - 1], next: docPages[index + 1] };
}
