import { Button, Dropdown, Label } from '@heroui/react';
import { Check, Globe } from 'lucide-react';
import { useLocation } from 'wouter';

import {
  type Locale,
  localeNames,
  localeSwitchUrl,
  locales,
  storeLocale,
} from '../i18n/config.ts';
import { loadLocale } from '../i18n/locale-data.ts';
import { useI18n } from '../i18n/provider.tsx';
import { cn } from '../lib/cn.ts';

/** The language menu loads the first time its trigger opens or is hovered. */
export function LanguageMenu({
  className,
  isOpen,
  onOpenChange,
}: {
  className?: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { locale, t } = useI18n();
  const [, navigate] = useLocation();

  async function choose(next: Locale) {
    if (next === locale) return;
    // The app renders the new locale as soon as the path changes.
    try {
      await loadLocale(next);
    } catch {
      return;
    }
    storeLocale(next);
    navigate('~' + localeSwitchUrl(next), { replace: true });
  }

  return (
    <Dropdown isOpen={isOpen} onOpenChange={onOpenChange}>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={t.language.menuLabel}
        className={cn('header-language-trigger', className)}
      >
        <Globe aria-hidden="true" className="size-4" />
      </Button>
      <Dropdown.Popover
        placement="bottom start"
        containerPadding={16}
        className="header-language-popover"
      >
        <Dropdown.Menu
          selectionMode="single"
          selectedKeys={[locale]}
          disallowEmptySelection
          aria-label={t.language.menuLabel}
          onAction={(key) => void choose(String(key) as Locale)}
        >
          {locales.map((item) => (
            <Dropdown.Item key={item} id={item} textValue={localeNames[item]}>
              <Check
                aria-hidden="true"
                className="header-language-check size-3.5"
                style={{ visibility: item === locale ? 'visible' : 'hidden' }}
              />
              <Label lang={item}>{localeNames[item]}</Label>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
