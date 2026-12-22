import {
  DocumentReader,
  documentExcerpt,
  type ReaderInput,
  renderDocumentHtml,
} from 'heroui-editor/reader';

export interface Release {
  /** Goes into the address, for example `2-4-0`. */
  id: string;
  version: string;
  /** Day of the release, for example `2026-12-22`. */
  date: string;
  title: string;
  document: ReaderInput;
}

const day = (release: Release) => release.date.slice(0, 10);

/** Newest day first; on the same day the higher version comes first. */
export function sortReleases(releases: readonly Release[]): Release[] {
  return [...releases].sort(
    (a, b) =>
      day(b).localeCompare(day(a)) ||
      b.version.localeCompare(a.version, 'en', { numeric: true })
  );
}

/** The same day everywhere, whatever the time zone of the reader. */
export function formatDay(
  date: string,
  locale: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'long' }
) {
  return new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: 'UTC',
  }).format(new Date(`${date.slice(0, 10)}T00:00:00Z`));
}

/** What changed, without an editor on the page. */
export function ReleaseNotes({
  release,
  locale,
}: {
  release: Release;
  locale?: string;
}) {
  return (
    <div className="text-[0.9375rem] leading-7">
      <DocumentReader
        document={release.document}
        idPrefix={`${release.id}-`}
        lang={locale}
      />
    </div>
  );
}

const escapes: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};
const escape = (text: string) =>
  text
    // XML has no place for these, not even escaped.
    .replace(/(?![\t\n\r])\p{Cc}/gu, '')
    .replace(/[&<>"]/g, (char) => escapes[char]);

/** Feed readers bring their own look; the classes mean nothing there. */
const plainHtml = (document: ReaderInput) =>
  renderDocumentHtml(document).replace(
    / (?:class|style|id|dir|lang|data-[\w-]+|aria-[\w-]+)="[^"]*"/g,
    ''
  );

/**
 * RSS 2.0 for the releases. Return it from `/changelog.xml` with the type
 * `application/rss+xml; charset=utf-8`.
 */
export function releaseFeed({
  title,
  description,
  url,
  feedUrl,
  language = 'en',
  releases,
}: {
  title: string;
  description: string;
  /** Address of the changelog page. Releases link to `url#id`. */
  url: string;
  /** Address of the feed itself. */
  feedUrl: string;
  language?: string;
  releases: readonly Release[];
}) {
  const items = sortReleases(releases).map((release) => {
    const link = escape(`${url}#${release.id}`);
    return [
      '    <item>',
      `      <title>${escape(`${release.version}: ${release.title}`)}</title>`,
      `      <link>${link}</link>`,
      `      <guid isPermaLink="true">${link}</guid>`,
      `      <pubDate>${new Date(`${day(release)}T00:00:00Z`).toUTCString()}</pubDate>`,
      `      <description>${escape(documentExcerpt(release.document))}</description>`,
      `      <content:encoded>${escape(plainHtml(release.document))}</content:encoded>`,
      '    </item>',
    ].join('\n');
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    '  <channel>',
    `    <title>${escape(title)}</title>`,
    `    <link>${escape(url)}</link>`,
    `    <description>${escape(description)}</description>`,
    `    <language>${escape(language)}</language>`,
    `    <atom:link href="${escape(feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}
