import { demandPart } from './demand-part.tsx';
import { demandStore } from './demand-store.ts';
import type { EditorProps } from './editor-config.ts';

// Documents without section links never download this.
const HeadingLinkLayer = demandPart(
  demandStore(() => import('./heading-link-layer.tsx')),
  (part) => part.default,
  { quiet: true }
);

export function HeadingLinks({
  links,
}: {
  links: EditorProps['headingLinks'];
}) {
  if (!links) return null;
  return <HeadingLinkLayer {...(links === true ? {} : links)} />;
}
