import { documentExcerpt } from 'heroui-editor/reader';
import { listPosts, postPath } from '../../lib/posts';

const escapes: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
};
const text = (value: string) =>
  value.replace(/[&<>]/g, (sign) => escapes[sign]);

export async function GET() {
  const site = process.env.SITE_URL ?? 'http://localhost:3000';
  const items = (await listPosts()).map((post) => {
    const link = site + postPath(post);
    return `
    <item>
      <title>${text(post.title || 'Untitled')}</title>
      <link>${link}</link>
      <guid isPermaLink="false">${site}/posts/${post.id}</guid>
      <pubDate>${post.published_at.toUTCString()}</pubDate>
      <description>${text(documentExcerpt(post.content, { length: 300 }))}</description>
    </item>`;
  });
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Field Notes</title>
    <link>${site}</link>
    <description>What we learned this week.</description>${items.join('')}
  </channel>
</rss>`;
  return new Response(feed, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
