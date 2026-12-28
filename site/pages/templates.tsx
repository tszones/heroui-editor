import { useGalleryAnchor } from '../components/styles/use-gallery-anchor.ts';
import { TemplateSection } from '../components/templates/template-section.tsx';
import { useMessages } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { templateGroups } from '../lib/template-groups.ts';
import './landing.css';
import './landing-hero.css';
import './components.css';
import './components-grid.css';
import './components-panels.css';
import './components-blocks.css';
import './components-ready.css';
import './components-strip.css';
import './templates.css';
import '../route-utilities/templates.css';

export function TemplatesPage() {
  useGalleryAnchor();
  const { templateStyles: t } = useMessages();
  return (
    <div className="landing-page styles-page templates-page">
      <Seo title={t.metaTitle} description={t.metaDescription} />
      <header className="styles-hero">
        <h1 className="landing-title">
          {t.title}
          <span>{t.titleAfter}</span>
        </h1>
      </header>
      {templateGroups.length > 1 ? (
        <nav className="style-jump" aria-label={t.jump}>
          {templateGroups.map(({ id }) => (
            <a key={id} href={`#${id}`}>
              {t.groups[id]}
            </a>
          ))}
        </nav>
      ) : null}
      {templateGroups.map(({ id, looks }) => (
        <TemplateSection key={id} id={id} looks={looks} />
      ))}
    </div>
  );
}
