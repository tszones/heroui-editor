import type { LinkSearch, MentionSearch } from 'heroui-editor';
import { useMessages } from '../../i18n/provider.tsx';
import { EmptyTemplates } from '../../registry/empty-templates.tsx';
import { LinkPicker } from '../../registry/link-picker.tsx';
import { MentionList } from '../../registry/mention-list.tsx';
import { MentionStrip } from '../../registry/mention-strip.tsx';
import { MentionTabs } from '../../registry/mention-tabs.tsx';

const matches = (name: string, query: string) =>
  name.toLowerCase().includes(query.trim().toLowerCase());

/** Styles whose sample items are in the language of the page. */
export function SampleMenu() {
  const { pages } = useMessages().componentStyles.items;
  const search: LinkSearch = (query) =>
    pages.filter(({ title }) => matches(title, query));
  return <LinkPicker search={search} />;
}

export function SampleTabs() {
  const { kinds, targets } = useMessages().componentStyles.items;
  const search: MentionSearch = (query) =>
    targets.filter(({ name }) => matches(name, query));
  return <MentionTabs labels={kinds} search={search} />;
}

function usePeople(): MentionSearch {
  const { people } = useMessages().componentStyles.items;
  return (query) => people.filter(({ name }) => matches(name, query));
}

export function SamplePeople() {
  return <MentionList search={usePeople()} />;
}

export function SampleFaces() {
  return <MentionStrip search={usePeople()} />;
}

export function SampleTemplates() {
  const { templates } = useMessages().componentStyles.items;
  return <EmptyTemplates templates={templates} />;
}
