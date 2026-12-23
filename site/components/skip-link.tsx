import type { MouseEvent } from 'react';
import { useMessages } from '../i18n/provider.tsx';

function skip(event: MouseEvent) {
  const content = document.querySelector<HTMLElement>('.docs-main, main > *');
  if (!content) return;
  event.preventDefault();
  content.tabIndex = -1;
  content.focus();
}

/** The first stop for Tab on every page. It leads past the menus. */
export function SkipLink() {
  const { header } = useMessages();
  return (
    <a
      href="#content"
      onClick={skip}
      className="skip-link button button--sm button--primary"
    >
      {header.skip}
    </a>
  );
}
