import { Dropdown, Label } from '@heroui/react';
import { Check } from 'lucide-react';
import { useLocation } from 'wouter';

import {
  type Locale,
  localeNames,
  localeSwitchUrl,
  locales,
  storeLocale,
} from '../i18n/config.ts';
import { loadLocale, registeredLocale, registerLocale } from '../i18n/locale-data.ts';
import { useI18n } from '../i18n/provider.tsx';
import { isPlaygroundPath } from '../i18n/use-locale-redirect.ts';
import type { MenuProps } from './language-switcher.tsx';
import { languageImport } from './language-import.ts';

const playground = languageImport('language-playground', () => import('./language-playground.tsx'));
const siteText = languageImport('zh-CN', () => import('../i18n/messages/zh-CN/index.ts'));
const editorText = languageImport('zh-cn', () => import('heroui-editor/locales/zh-CN'));

async function prepareLocale(next: Locale) {
  if (next !== 'zh-CN' || registeredLocale(next)) {
    await loadLocale(next);
    return;
  }
  const [site, editor] = await Promise.all([siteText(), editorText()]);
  registerLocale(next, { messages: site.zhCN, editorMessages: editor.zhCN });
}

// Retry only resource loading. Never replay a navigation from an old document.
function preparePlayground(next: Locale) {
  return Promise.all([prepareLocale(next), playground()]);
}

/** The language choices load on first open or trigger prefetch. */
export function LanguageMenu({ begin, onReady, onFailure }: MenuProps) {
  const { locale, path, t } = useI18n();
  const [, navigate] = useLocation();

  async function choose(next: Locale) {
    // An explicit re-selection also supersedes an earlier, slower choice.
    const playgroundPath = isPlaygroundPath(path);
    const current = begin(playgroundPath);
    if (next === locale) return;
    if (playgroundPath) {
      try {
        const [, { PlaygroundLanguageChange }] = await preparePlayground(next);
        if (current()) {
          onReady(
            <PlaygroundLanguageChange
              next={next}
              current={current}
              done={() => onReady(null)}
            />
          );
        }
      } catch {
        if (current()) onFailure({ current, load: () => preparePlayground(next) });
      }
      return;
    }
    try {
      await prepareLocale(next);
    } catch {
      if (current()) onFailure({ current, load: () => prepareLocale(next) });
      return;
    }
    if (!current()) return;
    storeLocale(next);
    navigate('~' + localeSwitchUrl(next), { replace: true });
  }

  return (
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
  );
}
