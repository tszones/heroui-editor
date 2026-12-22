import { Link } from 'wouter';
import { legalMessages } from '../i18n/messages/legal.ts';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';

function LegalText({ text }: { text: string }) {
  return text.split(/(support@tszones\.com|\/purchases)/).map((part, index) => {
    const key = `${index}-${part}`;
    const className = 'underline underline-offset-4 hover:text-(--accent-text)';
    if (part === 'support@tszones.com')
      return (
        <a key={key} href="mailto:support@tszones.com" className={className}>
          {part}
        </a>
      );
    if (part === '/purchases')
      return (
        <Link key={key} href="/purchases" className={className}>
          {part}
        </Link>
      );
    return part;
  });
}

function LegalPage({ document }: { document: 'terms' | 'privacy' }) {
  const { locale } = useI18n();
  const legal = legalMessages[locale];
  const copy = legal[document];
  return (
    <article className="site-container max-w-3xl break-words py-12 text-foreground sm:py-20">
      <Seo title={copy.pageTitle} description={copy.description} />
      <header className="mb-10">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {copy.title}
        </h1>
        <p className="mt-4 text-sm">
          <time dateTime="2026-12-21">{legal.updated}</time>
        </p>
      </header>
      <div className="space-y-9">
        {copy.sections.map((section) => (
          <section key={section.id} aria-labelledby={`legal-${section.id}`}>
            <h2 id={`legal-${section.id}`} className="text-lg font-semibold">
              {section.title}
            </h2>
            <div className="mt-3 space-y-3 text-base leading-7">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>
                  <LegalText text={paragraph} />
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}

export function TermsPage() {
  return <LegalPage document="terms" />;
}

export function PrivacyPage() {
  return <LegalPage document="privacy" />;
}
