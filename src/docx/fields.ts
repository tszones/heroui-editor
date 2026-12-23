/** A field such as a link or a page number: a command, then its result. */
export interface Field {
  command: string;
  /** Word shows the result. The command stays hidden. */
  inResult: boolean;
  url?: string;
  /** The contents list Word makes from the headings. */
  isContents?: boolean;
}

/** One address can be used in thousands of places. */
const maxUrl = 8000;

/** An address too long for any browser becomes one that no link accepts. */
export const shortUrl = (url: string) =>
  url.length > maxUrl ? 'too-long:' + url.slice(0, 200) : url;

/** `HYPERLINK "https://…" \l "part"`, with or without quotes. */
export function linkOfField(command: string): string | undefined {
  const match = /^\s*HYPERLINK\s+(.*)$/is.exec(command);
  if (!match) return undefined;
  let url = '';
  let part = '';
  let isPart = false;
  for (const [, flag, quoted, plain] of match[1].matchAll(
    /\\(\w)|"([^"]*)"|([^\s"\\]\S*)/g
  )) {
    if (flag) {
      isPart = flag === 'l';
      // The words after these are a tooltip and the name of a window.
      if (flag === 'o' || flag === 't') break;
      continue;
    }
    const value = quoted ?? plain ?? '';
    if (isPart) part = value;
    else url ||= value;
    isPart = false;
  }
  return shortUrl(url + (part ? '#' + part : '')) || undefined;
}
