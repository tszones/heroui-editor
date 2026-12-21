import { ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';
import { useI18n } from '../../i18n/provider.tsx';
import { LanguageSwitcher } from '../language-switcher.tsx';
import { SiteBrand } from '../site-brand.tsx';
import { ThemeSwitcher } from '../theme-toggle.tsx';
import { EmailEditorPreview } from './email-editor-preview.tsx';
import './email-workbench.css';

export function EmailWorkbench() {
  const { t } = useI18n();
  return (
    <div className="email-workbench" data-email-workbench="">
      <header className="email-workbench-bar">
        <div className="email-workbench-start">
          <SiteBrand />
          <Link href="/blocks" className="email-back">
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            {t.header.nav.templates}
          </Link>
        </div>
        <div className="email-workbench-end">
          <LanguageSwitcher compact />
          <ThemeSwitcher />
        </div>
      </header>
      <EmailEditorPreview />
    </div>
  );
}
