import { Link } from 'wouter';
import { useMessages } from '../i18n/provider.tsx';
import { SiteBrand } from './site-brand.tsx';

export function SiteFooter() {
  const t = useMessages();
  return (
    <footer className="site-footer border-t border-separator">
      <div className="site-container flex flex-col gap-7 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3">
          <SiteBrand />
          <p className="text-xs leading-5 text-muted">{t.footer.tagline}</p>
        </div>
        <nav
          aria-label={t.footer.navLabel}
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted"
        >
          <Link href="/docs/introduction" className="hover:text-foreground">
            {t.footer.documentation}
          </Link>
          <Link href="/examples" className="hover:text-foreground">
            {t.footer.examples}
          </Link>
          <Link href="/playground" className="hover:text-foreground">
            {t.footer.playground}
          </Link>
          <Link href="/blocks" className="hover:text-foreground">
            {t.footer.templates}
          </Link>
          <Link href="/themes" className="hover:text-foreground">
            {t.themes.nav}
          </Link>
          <Link href="/docs/ai-tools" className="hover:text-foreground">
            {t.footer.aiTools}
          </Link>
          <a href="/llms.txt" className="hover:text-foreground">
            {t.footer.llms}
          </a>
          <a href="/licenses/NOTICE.txt" className="hover:text-foreground">
            {t.footer.licenses}
          </a>
          <a
            href="https://github.com/tszones/heroui-editor"
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground"
          >
            GitHub
          </a>
          <a
            href="https://heroui.com/docs/react/getting-started/quick-start"
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground"
          >
            HeroUI
          </a>
        </nav>
      </div>
    </footer>
  );
}
