import { $isLinkNode, type LinkNode } from '@lexical/link';
import { $getRoot } from 'lexical';
import { $walkNodes } from './selection-text.ts';
import { normalizeUrl } from './url-policy.ts';

const siteName =
  /^[^\s/?#]+\.(?!(?:md|mdx|markdown|html?|txt|pdf|png|jpe?g|gif|svg|webp|js|ts|jsx|tsx|json|ya?ml|toml|py|rs|sh|go|rb|css|csv|zip|ipynb)$)[a-z]{2,}$/i;

/**
 * In a file or a page `docs/setup.md` is a path. Somebody who types an address
 * leaves out `https://`, so without the `./` it would become a site.
 */
export function pathInFile(address: string): string {
  const [first] = address.split(/[/?#:]/, 1);
  if (!first || /^[.\\]/.test(first) || /^[a-z][\w+.-]*:/i.test(address))
    return address;
  return /^www\./i.test(first) || siteName.test(first)
    ? address
    : `./${address}`;
}

/**
 * Applies the same URL policy to already-parsed LinkNodes. Not in `link-url.ts`:
 * every editor starts with that file, and this one only comes with Markdown.
 */
export function $sanitizeLinks(): void {
  const links: LinkNode[] = [];
  $walkNodes($getRoot(), (node) => {
    if ($isLinkNode(node)) links.push(node);
  });
  for (const link of links) {
    if (!link.isAttached()) continue;
    const url = normalizeUrl(pathInFile(link.getURL().trim()));
    if (!url) {
      for (const child of link.getChildren()) link.insertBefore(child);
      link.remove(true);
    } else if (url !== link.getURL()) {
      link.setURL(url);
    }
  }
}
