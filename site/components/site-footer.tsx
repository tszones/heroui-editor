import { Link } from 'wouter';
import { SiteBrand } from './site-brand.tsx';

export function SiteFooter() {
  return (
    <footer className="border-t border-separator">
      <div className="site-container flex flex-col gap-6 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3">
          <SiteBrand />
          <p className="text-xs leading-5 text-muted">
            MIT editor code. Apache-2.0 docs adaptations. Unaffiliated with
            HeroUI.
          </p>
        </div>
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted"
        >
          <Link href="/docs/introduction" className="hover:text-foreground">
            Documentation
          </Link>
          <Link href="/docs/ai-tools" className="hover:text-foreground">
            AI tools
          </Link>
          <a href="/llms.txt" className="hover:text-foreground">
            llms.txt
          </a>
          <a href="/licenses/NOTICE.txt" className="hover:text-foreground">
            Licenses & notices
          </a>
          <a
            href="https://github.com/tszones/heroui-editor"
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground"
          >
            GitHub ↗
          </a>
          <a
            href="https://heroui.com/docs/react/getting-started/quick-start"
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground"
          >
            HeroUI ↗
          </a>
        </nav>
      </div>
    </footer>
  );
}
