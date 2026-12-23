import { Check } from 'lucide-react';
import { Link } from 'wouter';
import { ProActions, priceOf } from '../components/pro/actions.tsx';
import { Compare, Install, Questions } from '../components/pro/details.tsx';
import { Files } from '../components/pro/files.tsx';
import { useProMessages } from '../components/pro/messages.ts';
import { Tour } from '../components/pro/tour.tsx';
import { Transfer } from '../components/pro/transfer.tsx';
import { TrialFrame } from '../components/pro/trial-frame.tsx';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import type { Offer } from '../lib/offer.ts';
import './pro.css';
import './pro-stage.css';
import './pro-sections.css';
import './pro-film.css';
import '../route-utilities/pro.css';

function Hero({ offer }: { offer: Offer }) {
  const { hero } = useProMessages();
  return (
    <section className="pro-hero">
      <div className="pro-wrap pro-hero-head">
        <div>
          <h1 className="pro-display">
            {hero.title} <span>{hero.titleEnd}</span>
          </h1>
          <p className="pro-lead">{hero.body}</p>
        </div>
        <ProActions offer={offer} />
      </div>
      <div className="pro-wide">
        <TrialFrame kind="page" title={hero.frame} still="hero" />
      </div>
    </section>
  );
}

function Price({ offer }: { offer: Offer }) {
  const { price } = useProMessages();
  const { locale } = useI18n();
  return (
    <section
      className="pro-wrap pro-section pro-split"
      aria-labelledby="pro-price"
    >
      <div>
        <h2 id="pro-price" className="pro-title">
          {price.title}
        </h2>
        <p className="pro-price">
          <strong>{priceOf(offer, locale)}</strong> {price.once}
        </p>
        <ProActions offer={offer} />
      </div>
      <div>
        <ul className="pro-list">
          {price.items.map((item) => (
            <li key={item}>
              <Check aria-hidden="true" className="size-5 shrink-0" />
              {item}
            </li>
          ))}
        </ul>
        <Link href="/docs/quick-start" className="pro-link">
          {price.free}
        </Link>
      </div>
    </section>
  );
}

/** The paid page editor. The route opens only while `offer` is on sale. */
export function ProPage({ offer }: { offer: Offer }) {
  const text = useProMessages();
  const { locale } = useI18n();
  return (
    <div className="pro-page">
      <Seo
        title={text.pageTitle}
        description={formatMessage(text.metaDescription, {
          price: priceOf(offer, locale),
        })}
      />
      <Hero offer={offer} />
      <Tour />
      <Files />
      <Transfer />
      <Compare />
      <Install offer={offer} />
      <Price offer={offer} />
      <Questions />
    </div>
  );
}
