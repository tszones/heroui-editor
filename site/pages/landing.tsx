import displayFont from '@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2?url';
import { buttonVariants } from '@heroui/react';
import { ArrowRight } from 'lucide-react';
import { preload } from 'react-dom';
import { Link } from 'wouter';
import { DemoFilm, demoPoster } from '../components/demo-film.tsx';
import { ClosingSection } from '../components/landing/closing-section.tsx';
import { CopyCommand } from '../components/landing/copy-command.tsx';
import { DiagramScene } from '../components/landing/diagram-scene.tsx';
import { EditsScene } from '../components/landing/edits-scene.tsx';
import { HeroTitle } from '../components/landing/hero-title.tsx';
import { SlashScene } from '../components/landing/slash-scene.tsx';
import { SourceSection } from '../components/landing/source-section.tsx';
import { ThemePoster } from '../components/landing/theme-poster.tsx';
import { FaqSection } from '../components/landing-faq.tsx';
import { useMessages } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import './landing.css';
import './landing-hero.css';
import './landing-poster.css';
import './landing-poster-document.css';
import './landing-scenes.css';
import './landing-review.css';
import './landing-source.css';
import './landing-closing.css';
import '../route-utilities/landing.css';

function HeroSection() {
  const { hero } = useMessages();
  return (
    <section className="landing-hero">
      <HeroTitle />
      <p className="landing-lead">{hero.body}</p>
      <div className="landing-hero-actions">
        <Link
          href="/docs/installation"
          className={buttonVariants({ size: 'lg' })}
        >
          {hero.primaryCta}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <CopyCommand />
      </div>
      <DemoFilm />
      <ThemePoster />
    </section>
  );
}

function WritingSection() {
  const { writing } = useMessages();
  return (
    <section className="landing-section" aria-labelledby="writing-title">
      <h2 id="writing-title" className="landing-title">
        {writing.titleBefore} <kbd>/</kbd> <span>{writing.titleAfter}</span>
      </h2>
      <div className="writing-grid">
        <SlashScene />
        <EditsScene />
        <DiagramScene />
      </div>
    </section>
  );
}

export function LandingPage() {
  const t = useMessages();
  // The headline swaps fonts late without this and shifts its letters.
  preload(displayFont, { as: 'font', type: 'font/woff2', crossOrigin: '' });
  // The demo poster is the largest thing in the first screen; fetch it with the page.
  preload(demoPoster, { as: 'image', type: 'image/webp', fetchPriority: 'high' });
  return (
    <div className="landing-page">
      <Seo title={t.seo.title} description={t.seo.description} />
      <HeroSection />
      <WritingSection />
      <SourceSection />
      <FaqSection />
      <ClosingSection />
    </div>
  );
}
