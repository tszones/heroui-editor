import { ScrollShadow, Tabs } from '@heroui/react';
import { type ComponentType, useState } from 'react';
import { useI18n, useMessages } from '../../i18n/provider.tsx';
import { ChangelogEditor } from '../../registry/changelog-editor.tsx';
import { ChangelogList } from '../../registry/changelog-list.tsx';
import {
  type Release,
  releaseFeed,
} from '../../registry/changelog-release.tsx';
import { ChangelogTimeline } from '../../registry/changelog-timeline.tsx';
import { ChangelogVersions } from '../../registry/changelog-versions.tsx';

const days = [
  '2026-12-21',
  '2026-12-12',
  '2026-12-03',
  '2026-11-18',
  '2026-11-04',
];

const text = (value: string) => ({ type: 'text', version: 1, text: value });

/** A sentence and a list, in the shape the editor saves. */
function notes(intro: string, items: readonly string[]) {
  const list = {
    type: 'list',
    version: 1,
    listType: 'bullet',
    tag: 'ul',
    start: 1,
    children: items.map((item, index) => ({
      type: 'listitem',
      version: 1,
      value: index + 1,
      children: [text(item)],
    })),
  };
  const children = [
    { type: 'paragraph', version: 1, children: [text(intro)] },
    list,
  ];
  return JSON.stringify({ root: { type: 'root', version: 1, children } });
}

type View = 'page' | 'write' | 'feed';

function ChangelogStage({
  look: Look,
  className,
  ground = '',
}: {
  look: ComponentType<{ releases: readonly Release[]; locale?: string }>;
  className: string;
  /** Behind the page. */
  ground?: string;
}) {
  const { changelog: t } = useMessages().templateStyles;
  const { locale } = useI18n();
  const [view, setView] = useState<View>('page');
  const [releases, setReleases] = useState<Release[]>(() =>
    t.releases.map(({ version, title, intro, items }, index) => ({
      id: version.replaceAll('.', '-'),
      version,
      title,
      date: days[index],
      document: notes(intro, items),
    }))
  );
  const feed = releaseFeed({
    title: t.title,
    description: t.description,
    url: 'https://example.com/changelog',
    feedUrl: 'https://example.com/changelog.xml',
    language: locale,
    releases,
  });
  const panel = 'min-h-0 flex-1 overflow-y-auto p-0 [scrollbar-width:thin]';
  return (
    <Tabs
      className="min-h-0 flex-1 gap-0"
      selectedKey={view}
      onSelectionChange={(key) => setView(key as View)}
    >
      <Tabs.ListContainer className="mx-auto my-2.5 w-fit shrink-0">
        <Tabs.List aria-label={t.title}>
          {(['page', 'write', 'feed'] as const).map((id) => (
            <Tabs.Tab key={id} id={id} className="whitespace-nowrap">
              {t.views[id]}
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>
      <Tabs.Panel id="page" className={`${panel} ${ground}`}>
        <div className={`mx-auto px-5 py-8 ${className}`}>
          <h3 className="pb-8 text-3xl font-semibold tracking-tight">
            {t.title}
          </h3>
          <Look locale={locale} releases={releases} />
        </div>
      </Tabs.Panel>
      <Tabs.Panel id="write" className={panel}>
        <div className="mx-auto flex min-h-full max-w-[46rem] flex-col px-5 py-6">
          <ChangelogEditor
            draft="templates-changelog"
            labels={t.labels}
            onPublish={(release) => {
              setReleases((all) => [
                release,
                ...all.filter(({ id }) => id !== release.id),
              ]);
              setView('page');
            }}
          />
        </div>
      </Tabs.Panel>
      <Tabs.Panel id="feed" className={`${panel} flex`}>
        <ScrollShadow orientation="horizontal" className="flex-1 p-5">
          <pre className="text-xs leading-6">{feed}</pre>
        </ScrollShadow>
      </Tabs.Panel>
    </Tabs>
  );
}

export const ChangelogStageTimeline = () => (
  <ChangelogStage look={ChangelogTimeline} className="max-w-[56rem]" />
);

export const ChangelogStageVersions = () => (
  <ChangelogStage
    look={ChangelogVersions}
    className="max-w-[42rem]"
    ground="bg-background"
  />
);

export const ChangelogStageList = () => (
  <ChangelogStage look={ChangelogList} className="max-w-[44rem]" />
);
