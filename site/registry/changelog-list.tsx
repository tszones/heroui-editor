'use client';

import { Disclosure } from '@heroui/react';
import {
  formatDay,
  type Release,
  ReleaseNotes,
  sortReleases,
} from './changelog-release';

/** Newest month first, in the order `sortReleases` gives. */
function byMonth(releases: readonly Release[]) {
  const months = new Map<string, Release[]>();
  for (const release of sortReleases(releases)) {
    const month = release.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), release]);
  }
  return [...months];
}

/** One row per version, for products that release often. A row opens its notes. */
export function ChangelogList({
  releases,
  locale = 'en',
}: {
  releases: readonly Release[];
  locale?: string;
}) {
  return (
    <div className="flex flex-col gap-10">
      {byMonth(releases).map(([month, items], group) => (
        <section key={month}>
          <h2 className="pb-2 text-sm font-semibold">
            {formatDay(`${month}-01`, locale, {
              year: 'numeric',
              month: 'long',
            })}
          </h2>
          {items.map((release, index) => (
            <Disclosure
              key={release.id}
              id={release.id}
              defaultExpanded={group === 0 && index === 0}
              className="border-t border-separator"
            >
              <Disclosure.Heading>
                <Disclosure.Trigger className="flex w-full items-baseline gap-4 py-3 text-start text-[0.9375rem]">
                  <span className="w-14 shrink-0 text-muted tabular-nums">
                    {release.version}
                  </span>
                  <span className="min-w-0 flex-1 font-medium">
                    {release.title}
                  </span>
                  <time
                    dateTime={release.date}
                    className="shrink-0 text-sm text-muted max-sm:hidden"
                  >
                    {formatDay(release.date, locale, {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </time>
                  <Disclosure.Indicator className="shrink-0 self-center text-muted" />
                </Disclosure.Trigger>
              </Disclosure.Heading>
              <Disclosure.Content>
                <Disclosure.Body className="-mx-2 pb-4 sm:ps-18">
                  <ReleaseNotes release={release} locale={locale} />
                </Disclosure.Body>
              </Disclosure.Content>
            </Disclosure>
          ))}
        </section>
      ))}
    </div>
  );
}
