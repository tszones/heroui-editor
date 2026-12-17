import { Button, Dropdown, Label } from '@heroui/react';
import { Check, CodeXml, Ellipsis, Github, Tag } from 'lucide-react';
import { useLocation } from 'wouter';
import {
  type Locale,
  localeNames,
  localeSwitchUrl,
  locales,
  storeLocale,
} from '../i18n/config.ts';
import { useI18n } from '../i18n/provider.tsx';

const repository = 'https://github.com/tszones/heroui-editor';

function MoreLinkItems() {
  const { t } = useI18n();
  return (
    <Dropdown.Section aria-label={t.header.moreMenu}>
      <Dropdown.Item id="pricing" textValue={t.header.nav.pricing}>
        <Tag aria-hidden="true" className="header-more-icon" />
        <Label>{t.header.nav.pricing}</Label>
      </Dropdown.Item>
      <Dropdown.Item id="ai-tools" textValue={t.header.nav.aiTools}>
        <CodeXml aria-hidden="true" className="header-more-icon" />
        <Label>{t.header.nav.aiTools}</Label>
      </Dropdown.Item>
      <Dropdown.Item id="github" textValue="GitHub">
        <Github aria-hidden="true" className="header-more-icon" />
        <Label>GitHub</Label>
      </Dropdown.Item>
    </Dropdown.Section>
  );
}

function MoreLanguageItems({ locale }: { locale: Locale }) {
  const { t } = useI18n();
  return (
    <Dropdown.Section
      aria-label={t.language.menuLabel}
      className="header-more-language"
    >
      {locales.map((item) => (
        <Dropdown.Item key={item} id={item} textValue={localeNames[item]}>
          <Check
            aria-hidden="true"
            className="header-more-check"
            style={{ visibility: item === locale ? 'visible' : 'hidden' }}
          />
          <Label>{localeNames[item]}</Label>
        </Dropdown.Item>
      ))}
    </Dropdown.Section>
  );
}

export function HeaderMoreMenu() {
  const { locale, t } = useI18n();
  const [, navigate] = useLocation();

  function handleAction(key: string) {
    if (key === 'pricing') navigate('/pricing');
    if (key === 'ai-tools') navigate('/docs/ai-tools');
    if (key === 'github')
      window.open(repository, '_blank', 'noopener,noreferrer');
    if ((key === 'en' || key === 'zh-CN') && key !== locale) {
      storeLocale(key);
      navigate('~' + localeSwitchUrl(key), { replace: true });
    }
  }

  return (
    <Dropdown>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={t.header.moreMenu}
        className="site-header-icon-button header-more-trigger"
      >
        <Ellipsis aria-hidden="true" className="size-4" />
      </Button>
      <Dropdown.Popover
        placement="bottom end"
        offset={8}
        className="header-more-popover"
      >
        <Dropdown.Menu
          aria-label={t.header.moreMenu}
          onAction={(key) => handleAction(String(key))}
        >
          <MoreLinkItems />
          <MoreLanguageItems locale={locale} />
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
