import { ChevronDown } from 'lucide-react';
import { useMessages } from '../i18n/provider.tsx';
import { InlineText } from './inline-text.tsx';

export function FaqSection() {
  const t = useMessages();
  return (
    <section
      id="faq"
      className="landing-section border-t border-separator py-16 sm:py-24"
      aria-labelledby="faq-title"
    >
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="max-w-md">
          <h2
            id="faq-title"
            className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
          >
            {t.faq.title}
          </h2>
          <p className="mt-4 text-base leading-7 text-muted">{t.faq.body}</p>
        </div>
        <div className="min-w-0 border-b border-separator">
          {t.faq.items.map((item) => (
            <details
              key={item.question}
              className="landing-faq-item group border-t border-separator px-1 py-5"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium">
                {item.question}
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="mt-3 max-w-2xl text-sm leading-6 text-muted">
                <InlineText text={item.answer} />
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
