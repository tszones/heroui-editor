import { ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';
import { useI18n } from '../../i18n/provider.tsx';
import { LibrarySwitch } from '../library-switch.tsx';
import { LanguageSwitcher } from '../language-switcher.tsx';
import { SiteBrand } from '../site-brand.tsx';
import { ThemeSwitcher } from '../theme-toggle.tsx';
import { EmailEditorPreview } from './email-editor-preview.tsx';
import { RetiredNotice } from './retired-notice.tsx';
import './email-workbench.css';

export function EmailWorkbench() {
  const { t } = useI18n();
  return (
    <div className="email-workbench" data-email-workbench="">
      <header className="email-workbench-bar">
        <div className="email-workbench-start">
          <SiteBrand />
          <Link href="/examples" className="email-back">
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            {t.examples.title}
          </Link>
        </div>
        <div className="email-workbench-end">
          <LibrarySwitch />
          <LanguageSwitcher />
          <ThemeSwitcher />
        </div>
      </header>
      <h1 className="sr-only">{t.blockMeta['email-editor'].title}</h1>
      <RetiredNotice className="px-4 pt-4 text-center" />
      <EmailEditorPreview />
    </div>
  );
}
