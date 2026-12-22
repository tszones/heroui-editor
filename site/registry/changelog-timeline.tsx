import {
  formatDay,
  type Release,
  ReleaseNotes,
  sortReleases,
} from './changelog-release';

/** Days on the left, what changed on the right. The day stays while reading. */
export function ChangelogTimeline({
  releases,
  locale = 'en',
}: {
  releases: readonly Release[];
  locale?: string;
}) {
  return (
    <ol className="flex flex-col">
      {sortReleases(releases).map((release) => (
        <li
          key={release.id}
          id={release.id}
          className="grid scroll-mt-20 gap-x-10 gap-y-2 border-t border-separator py-10 first:border-t-0 first:pt-0 md:grid-cols-[10rem_minmax(0,1fr)]"
        >
          <p className="flex items-baseline gap-3 self-start text-sm text-muted md:sticky md:top-6 md:flex-col md:gap-1 md:pt-1.5">
            <time dateTime={release.date}>
              {formatDay(release.date, locale)}
            </time>
            <span className="tabular-nums">{release.version}</span>
          </p>
          <article className="flex min-w-0 flex-col gap-3">
            <h2 className="text-2xl leading-tight font-semibold tracking-tight text-balance">
              <a
                href={`#${release.id}`}
                className="underline-offset-4 hover:underline"
              >
                {release.title}
              </a>
            </h2>
            <ReleaseNotes release={release} locale={locale} />
          </article>
        </li>
      ))}
    </ol>
  );
}
