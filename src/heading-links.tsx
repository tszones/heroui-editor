import { lazy, Suspense } from 'react';
import type { EditorProps } from './editor-config.ts';

// Documents without section links never download this.
const HeadingLinkLayer = lazy(() => import('./heading-link-layer.tsx'));

export function HeadingLinks({
  links,
}: {
  links: EditorProps['headingLinks'];
}) {
  if (!links) return null;
  return (
    <Suspense>
      <HeadingLinkLayer {...(links === true ? {} : links)} />
    </Suspense>
  );
}
