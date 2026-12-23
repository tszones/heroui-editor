import { Link } from 'wouter';
import { VisitSwitch } from '../components/visit-switch.tsx';
import { legalMessages } from '../i18n/messages/legal.ts';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { type Offer, offer, offerOnSale } from '../lib/offer.ts';
import '../route-utilities/legal.css';

/** The name the terms use for the retired product. */
const retired = offer.name.replace('HeroUI Editor ', '');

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

/** Pages load after the address is read, so the browser misses the section. */
function showLinked(heading: HTMLElement | null) {
  if (heading && window.location.hash === `#${heading.id}`)
    heading.scrollIntoView();
}

function LegalPage({
  document,
  onSale = null,
}: {
  document: 'terms' | 'privacy';
  onSale?: Offer | null;
}) {
  const { locale } = useI18n();
  const legal = legalMessages[locale];
  const copy = legal[document];
  // Orders of the retired product keep their terms after another one goes on sale.
  const product = onSale
    ? formatMessage(legal.products, { product: onSale.name, retired })
    : retired;
  return (
    <article className="site-container max-w-3xl break-words py-12 text-foreground sm:py-20">
      <Seo
        title={copy.pageTitle}
        description={formatMessage(copy.description, { product })}
      />
      <header className="mb-10">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {copy.title}
        </h1>
        <p className="mt-4 text-sm">
          <time dateTime="2026-12-23">{legal.updated}</time>
        </p>
      </header>
      <div className="space-y-9">
        {copy.sections.map((section) => (
          <section key={section.id} aria-labelledby={`legal-${section.id}`}>
            <h2
              ref={showLinked}
              id={`legal-${section.id}`}
              className="scroll-mt-24 text-lg font-semibold"
            >
              {section.title}
            </h2>
            <div className="mt-3 space-y-3 text-base leading-7">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>
                  <LegalText text={formatMessage(paragraph, { product })} />
                </p>
              ))}
              {section.id === 'analytics' ? (
                <VisitSwitch label={legal.countVisits} />
              ) : null}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}

export function TermsPage({ onSale = offerOnSale }: { onSale?: Offer | null }) {
  return <LegalPage document="terms" onSale={onSale} />;
}

export function PrivacyPage() {
  return <LegalPage document="privacy" />;
}
