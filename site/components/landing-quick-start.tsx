import { ArrowUpRight } from 'lucide-react';
import { Link } from 'wouter';
import { useMessages } from '../i18n/provider.tsx';

const stepHrefs = [
  '/blocks/click-to-edit',
  '/docs/source-registry',
  '/docs/roadmap',
];

export function QuickStartSection() {
  const t = useMessages();
  return (
    <section
      id="quick-start"
      className="landing-section landing-start"
      aria-labelledby="quick-start-title"
    >
      <div className="landing-section-heading">
        <h2 id="quick-start-title">{t.quickStart.title}</h2>
        <p>{t.quickStart.body}</p>
      </div>
      <ol className="landing-start-steps">
        {t.quickStart.steps.map((step, index) => (
          <li key={step.title}>
            <Link href={stepHrefs[index]} className="landing-start-link">
              <h3>{step.title}</h3>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
