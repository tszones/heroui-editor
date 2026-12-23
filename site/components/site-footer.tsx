import { ArrowUpRight } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'wouter';
import { formatMessage, useMessages } from '../i18n/provider.tsx';
import { SiteBrand } from './site-brand.tsx';
import { type FooterItem, footerModel } from './site-footer-model.ts';
import { SubscribeForm } from './subscribe-form.tsx';

function FooterAnchor({ item }: { item: FooterItem }) {
  const t = useMessages();
  const content = (
    <>
      {item.label}
      {item.kind === 'external' ? (
        <ArrowUpRight aria-hidden="true" className="site-footer-external" />
      ) : null}
    </>
  );
  if (item.kind === 'route') {
    return (
      <Link href={item.href} className="site-footer-link">
        {content}
      </Link>
    );
  }
  return (
    <a
      href={item.href}
      className="site-footer-link"
      {...(item.kind === 'external'
        ? {
            target: '_blank',
            rel: 'noreferrer',
            'aria-label': formatMessage(t.footer.externalLabel, {
              label: item.label,
            }),
          }
        : {})}
    >
      {content}
    </a>
  );
}

function FooterGroup({ title, items }: { title: string; items: FooterItem[] }) {
  const id = useId();
  return (
    <section className="site-footer-group" aria-labelledby={id}>
      <h2 id={id} className="site-footer-heading">
        {title}
      </h2>
      <ul className="site-footer-list">
        {items.map((item) => (
          <li key={item.href}>
            <FooterAnchor item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SiteFooter() {
  const t = useMessages();
  const { groups, legal } = footerModel(t);
  const subscribeHeadingId = useId();
  const subscribeNoteId = useId();

  return (
    <footer className="site-footer">
      <div className="site-container site-footer-inner">
        <nav aria-label={t.footer.navLabel}>
          <div className="site-footer-main">
            <div className="site-footer-brand">
              <SiteBrand />
            </div>
            <div className="site-footer-groups">
              {groups.map((group) => (
                <FooterGroup
                  key={group.title}
                  title={group.title}
                  items={group.items}
                />
              ))}
            </div>
          </div>
          <section
            className="mt-10 max-w-xl"
            aria-labelledby={subscribeHeadingId}
          >
            <h2 id={subscribeHeadingId} className="site-footer-heading">
              {t.subscribe.heading}
            </h2>
            <p
              id={subscribeNoteId}
              className="text-sm leading-6 text-muted"
            >
              {t.subscribe.note}
            </p>
            <SubscribeForm className="mt-4" describedBy={subscribeNoteId} />
          </section>
          <div className="site-footer-meta">
            <p className="site-footer-tagline">{t.footer.tagline}</p>
            <ul className="site-footer-meta-list">
              {legal.map((item) => (
                <li key={item.href}>
                  <FooterAnchor item={item} />
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>
    </footer>
  );
}
