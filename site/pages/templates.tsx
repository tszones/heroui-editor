import { TemplateSection } from '../components/templates/template-section.tsx';
import { useMessages } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { templateGroups } from '../lib/template-groups.ts';

export function TemplatesPage() {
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
