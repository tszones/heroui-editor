import type { Locale } from '../i18n/config.ts';
import { localizedExamples } from '../i18n/localized-catalog.ts';
import { messages } from '../i18n/messages/index.ts';
import { exampleCategories } from './example-catalog.ts';

export const exampleFilters = ['All', ...exampleCategories] as const;
export type ExampleFilter = (typeof exampleFilters)[number];

export function parseExampleFilter(value: string | null): ExampleFilter {
  return value !== null && exampleFilters.includes(value as ExampleFilter)
    ? (value as ExampleFilter)
    : 'All';
}

export function examplesFor(
  filter: ExampleFilter,
  query: string,
  locale: Locale = 'en'
) {
  const normalized = query.trim().toLowerCase();
  const categories = messages[locale].exampleCategories;
  return localizedExamples(locale).filter((entry) => {
    if (filter !== 'All' && entry.category !== filter) return false;
    if (!normalized) return true;
    const category = categories[entry.category as keyof typeof categories];
    return `${entry.title} ${entry.description} ${entry.id} ${category}`
      .toLowerCase()
      .includes(normalized);
  });
}
