import { useSearchParams } from 'wouter';
import { localizedExamples } from '../i18n/localized-catalog.ts';
import { useI18n } from '../i18n/provider.tsx';
import { examplesFor, parseExampleFilter } from './example-query.ts';

export function useExampleQuery() {
  const { locale } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = parseExampleFilter(searchParams.get('category'));
  const query = searchParams.get('q') ?? '';
  const sourceExample = searchParams.get('example') ?? '';
  const entries = examplesFor(filter, query, locale);
  function setParam(
    key: string,
    value: string | null,
    options?: { replace?: boolean }
  ) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    }, options);
  }
  const clearQuery = () =>
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('q');
      return next;
    });
  return {
    exampleCount: localizedExamples(locale).length,
    filter,
    query,
    sourceExample,
    entries,
    setParam,
    clearQuery,
  };
}
