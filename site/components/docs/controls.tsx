/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { ThemeToggle } from '../theme-toggle.tsx';
import { DocsSearch } from './search.tsx';

export function DocsControls() {
  return (
    <div className="docs-controls">
      <div className="docs-controls-inner">
        <DocsSearch />
        <ThemeToggle className="docs-pill docs-icon-button" />
      </div>
    </div>
  );
}
