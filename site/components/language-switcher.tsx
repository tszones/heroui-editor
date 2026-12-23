import { Button } from '@heroui/react';
import { Globe } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';

import { useI18n } from '../i18n/provider.tsx';
import { cn } from '../lib/cn.ts';
import { loadPart } from '../lib/stale-build.ts';

const LanguageMenu = lazy(async () => ({
  default: (await loadPart(() => import('./language-menu.tsx'))).LanguageMenu,
}));

function prefetchMenu() {
  void import('./language-menu.tsx');
}

export function LanguageSwitcher({ className }: { className?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [activated, setActivated] = useState(false);
  const trigger = (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label={t.language.menuLabel}
      aria-haspopup="true"
      aria-expanded={open}
      className={cn('header-language-trigger', className)}
      onPress={() => {
        setActivated(true);
        setOpen(true);
      }}
      onPointerEnter={prefetchMenu}
      onPointerDown={prefetchMenu}
      onFocus={prefetchMenu}
    >
      <Globe aria-hidden="true" className="size-4" />
    </Button>
  );
  if (!activated) return trigger;
  return (
    <Suspense fallback={trigger}>
      <LanguageMenu
        className={className}
        isOpen={open}
        onOpenChange={setOpen}
      />
    </Suspense>
  );
}
