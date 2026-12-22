import { plainText } from './page-check.ts';

function lettersOnly(text: string): string {
  return plainText(text)
    .replaceAll('&nbsp;', ' ')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .toLowerCase();
}

/**
 * A demo on the page is a link of its own in Markdown: to the demo's source, or
 * to the page where it runs.
 */
function isDemoLink(line: string, pageUrl: string): boolean {
  const target = line.match(/^\[[^\]]+\]\(([^)#]+)(?:#[^)]*)?\)$/)?.[1];
  return target?.endsWith('.md') || target === pageUrl;
}

/** The page shows a note as a colored box instead of a word. */
const noteLabel = /^\*\*[^*]+\*\*$/;

function readableParts(markdown: string, pageUrl: string): string[] {
  return markdown
    .split('\n')
    .filter(
      (line) =>
        !line.startsWith('```') &&
        !isDemoLink(line, pageUrl) &&
        !noteLabel.test(line)
    )
    .flatMap((line) => (line.startsWith('|') ? line.split('|') : [line]))
    .map((part) =>
      part
        .replace(/^\s*\d+\. /, '')
        // A link reads as its words, except inside code.
        .replace(
          /`[^`]*`|!?\[([^\]]*)\]\([^)]*\)/g,
          (match, words?: string) => words ?? match
        )
        .trim()
    );
}

/** Lines of a page's Markdown version that its HTML does not contain. */
export function missingContent(markdown: string, html: string): string[] {
  const page = lettersOnly(
    html
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '')
      // The description counts: that is where a page introduces itself.
      .replace(/<meta name="description" content="([^"]*)"[^>]*>/g, '$1')
      .replace(/<[^>]+>/g, '')
  );
  const pageUrl = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? '';
  return readableParts(markdown, pageUrl).filter(
    (part) => !page.includes(lettersOnly(part))
  );
}
