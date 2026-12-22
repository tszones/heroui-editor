import type { MentionSearch } from 'heroui-editor';
import { useMessages } from '../../i18n/provider.tsx';

/** The people of the examples, in the language of the page. */
export function usePeople(): MentionSearch {
  const { people } = useMessages().componentStyles.items;
  return (query) =>
    people.filter(({ id, name }) =>
      `${name} ${id}`.toLowerCase().includes(query.toLowerCase())
    );
}
