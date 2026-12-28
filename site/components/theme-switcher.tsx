/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../THIRD_PARTY_NOTICES.md.
 */
import { ChevronDown } from 'lucide-react';
import {
  lazy,
  type KeyboardEvent,
  Suspense,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useI18n } from '../i18n/provider.tsx';
import { cn } from '../lib/cn.ts';
import { loadPart } from '../lib/stale-build.ts';
import { presetLabel } from '../lib/theme.ts';
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
} from '../lib/theme-store.ts';

const ThemeMenu = lazy(async () => ({
  default: (await loadPart(() => import('./theme-menu.tsx'))).ThemeMenu,
}));

function prefetchMenu() {
  void import('./theme-menu.tsx');
}

export function ThemeSwitcher({
  className,
  compact = false,
  hideLabelOnMobile = false,
  onNavigate,
}: {
  className?: string;
  compact?: boolean;
  hideLabelOnMobile?: boolean;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [activated, setActivated] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const { t } = useI18n();
  const state = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const show = () => {
    setActivated(true);
    setOpen(true);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    show();
  };
  return (
    <>
      <div
        ref={triggerRef}
        className={cn('popover__trigger theme-trigger', className)}
        data-slot="popover-trigger"
        role="button"
        tabIndex={0}
        aria-label={t.theme.designTheme}
        aria-expanded={open}
        title={`${t.theme.presets[state.preset as keyof typeof t.theme.presets] ?? presetLabel(state.preset)} — ${t.theme.modes[state.mode]}`}
        data-compact={compact || hideLabelOnMobile || undefined}
        onClick={show}
        onKeyDown={onKeyDown}
        onPointerEnter={prefetchMenu}
        onPointerDown={prefetchMenu}
        onFocus={prefetchMenu}
      >
        <img
          className="theme-trigger-swatch"
          src={`/theme-swatches/${['default', 'sky', 'lavender', 'mint', 'netflix', 'uber', 'spotify', 'coinbase', 'airbnb', 'discord', 'rabbit'].includes(state.preset) ? state.preset : 'default'}.png`}
          alt=""
          width={18}
          height={18}
        />
        <ChevronDown aria-hidden="true" className="theme-trigger-chevron" />
      </div>
      {activated ? (
        <Suspense fallback={null}>
          <ThemeMenu
            isOpen={open}
            onOpenChange={setOpen}
            triggerRef={triggerRef}
            onNavigate={onNavigate}
          />
        </Suspense>
      ) : null}
    </>
  );
}
