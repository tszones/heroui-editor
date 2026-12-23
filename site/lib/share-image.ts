import type { Locale } from '../i18n/config.ts';

export const shareImageSize = { width: 1200, height: 630 };

export const shareImageKinds = [
  'home',
  'components',
  'themes',
  'playground',
  'docs',
  'examples',
  'build-a-blog',
  'review-a-document',
  'edit-a-word-file',
  'word-to-markdown',
] as const;
export type ShareImageKind = (typeof shareImageKinds)[number];

const kindBySection: Record<string, ShareImageKind> = {
  components: 'components',
  blocks: 'components',
  themes: 'themes',
  playground: 'playground',
  docs: 'docs',
  examples: 'examples',
  'word-to-markdown': 'word-to-markdown',
};

/** `path` has no locale prefix. */
export function shareImageKind(path: string): ShareImageKind {
  // Tutorials are passed around on their own, so each has its own picture.
  return (
    shareImageKinds.find((kind) => path === `/docs/${kind}`) ??
    kindBySection[path.split('/')[1] ?? ''] ??
    'home'
  );
}

export function shareImagePath(kind: ShareImageKind, locale: Locale): string {
  return `/share/${kind}-${locale}.png`;
}
