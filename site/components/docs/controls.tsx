/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { LibrarySwitch } from '../library-switch.tsx';
import { HeaderLinks } from '../header-links.tsx';
import { LanguageSwitcher } from '../language-switcher.tsx';
import { ThemeModeButton } from '../theme-mode-button.tsx';
import { ThemeSwitcher } from '../theme-toggle.tsx';
import { DocsSearch } from './search.tsx';

export function DocsControls() {
  return (
    <div className="docs-controls">
      <div className="docs-controls-inner">
        <LibrarySwitch />
        <DocsSearch />
        <HeaderLinks />
        <LanguageSwitcher />
        <ThemeModeButton />
        <ThemeSwitcher className="docs-pill docs-theme-trigger" />
      </div>
    </div>
  );
}
