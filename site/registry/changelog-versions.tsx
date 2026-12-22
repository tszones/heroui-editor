import {
  formatDay,
  type Release,
  ReleaseNotes,
  sortReleases,
} from './changelog-release';

/** One sheet per version, led by its number. */
export function ChangelogVersions({
  releases,
  locale = 'en',
}: {
  releases: readonly Release[];
  locale?: string;
}) {
  return (
    <ol className="flex flex-col gap-4">
      {sortReleases(releases).map((release) => (
        <li
          key={release.id}
          id={release.id}
          className="scroll-mt-20 rounded-[min(1.5rem,calc(var(--radius)*3))] bg-surface p-6 text-surface-foreground shadow-surface sm:p-8"
        >
          <article className="flex flex-col gap-4">
            <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <p className="text-4xl leading-none font-semibold tracking-tighter tabular-nums sm:text-5xl">
                {release.version}
              </p>
              <time dateTime={release.date} className="text-sm text-muted">
                {formatDay(release.date, locale)}
              </time>
              <h2 className="basis-full pt-2 text-lg font-semibold text-balance">
                {release.title}
              </h2>
            </header>
            <ReleaseNotes release={release} locale={locale} />
          </article>
        </li>
      ))}
    </ol>
  );
}
