import { $isLinkNode, type LinkNode } from '@lexical/link';
import { $getRoot } from 'lexical';
import { $walkNodes } from './selection-text.ts';
import { normalizeUrl } from './url-policy.ts';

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
    const url = normalizeUrl(link.getURL());
    if (!url) {
      for (const child of link.getChildren()) link.insertBefore(child);
      link.remove(true);
    } else if (url !== link.getURL()) {
      link.setURL(url);
    }
  }
}
