import { attribute, plainText } from './page-check.ts';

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

/** A link reads as its words, except inside code. */
function linkWords(text: string): string {
  return text.replace(
    /`[^`]*`|!?\[([^\]]*)\]\([^)]*\)/g,
    (match, words?: string) => words ?? match
  );
}

function readableParts(markdown: string, pageUrl: string): string[] {
  let inCode = false;
  return markdown.split('\n').flatMap((line) => {
    if (line.startsWith('```')) {
      inCode = !inCode;
      return [];
    }
    // The page shows a code block as it is written, links included.
    if (inCode) return [line.trim()];
    if (isDemoLink(line, pageUrl) || noteLabel.test(line)) return [];
    const parts = line.startsWith('|') ? line.split('|') : [line];
    return parts.map((part) =>
      linkWords(part.replace(/^\s*\d+\. /, '')).trim()
    );
  });
}

/** Lines of a page's Markdown version that its HTML does not contain. */
export function missingContent(markdown: string, html: string): string[] {
  const page = lettersOnly(
    html
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '')
      // The description counts: that is where a page introduces itself.
      .replace(/<meta name="description" content="([^"]*)"[^>]*>/g, '$1')
      // A picture's description is part of the words its Markdown keeps.
      .replace(/<img\b[^>]*>/gi, (tag) =>
        plainText(attribute(tag, 'alt') ?? '')
      )
      .replace(/<[^>]+>/g, '')
  );
  const pageUrl = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? '';
  return readableParts(markdown, pageUrl).filter(
    (part) => !page.includes(lettersOnly(part))
  );
}
