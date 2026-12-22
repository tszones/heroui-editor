import { ChevronDown } from 'lucide-react';
import { useMessages } from '../i18n/provider.tsx';
import { InlineText } from './inline-text.tsx';

export function FaqSection() {
  const t = useMessages();
  return (
    <section
      id="faq"
      className="landing-section landing-faq"
      aria-labelledby="faq-title"
    >
      <div>
        <h2 id="faq-title" className="landing-title landing-faq-title">
          {t.faq.title}
        </h2>
        <div className="min-w-0 border-b border-separator">
          {t.faq.items.map((item) => (
            <details
              key={item.question}
              className="landing-faq-item group border-t border-separator"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-medium">
                {item.question}
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="-mt-2 max-w-2xl pb-5 text-sm leading-6 text-muted">
                <InlineText text={item.answer} />
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
