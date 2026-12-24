import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { DemoFilm } from '../site/components/demo-film.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { pageOffer } from '../site/lib/offer.ts';
import { PricingPage } from '../site/pages/pricing.tsx';

const read = (path: string) =>
  readFileSync(new URL(`../${path}`, import.meta.url));

const demo = [
  '[![Watch the 30-second demo: an empty project becomes a working editor](https://demo.tszones.com/poster.jpg)](https://demo.tszones.com/demo-30s.mp4)',
].join('');

for (const locale of ['en', 'zh-CN'] as const) {
  test(`${locale}: the demo shows a poster and waits for play`, () => {
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/">
        <DemoFilm />
      </SiteI18nProvider>
    );
    expect(html).toMatch(/<video[^>]*src="\/demo\/demo-30s\.mp4"/);
    expect(html).toMatch(/<video[^>]*poster="\/demo\/poster\.webp"/);
    expect(html).toMatch(/<video[^>]*preload="none"/);
    expect(html).toMatch(/<video[^>]*width="1440"/);
    expect(html).toMatch(/<video[^>]*height="810"/);
    expect(html).toMatch(/<video[^>]*playsinline=""/i);
    expect(html).toMatch(/<video[^>]*aria-label=/);
    expect(html).not.toMatch(/autoplay/);
    expect(html).toContain('demo-play');
    expect(html).toContain('demo-caption');
  });

  test(`${locale}: pricing shows the demo after the offer`, () => {
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/pricing">
        <Router base={locale === 'en' ? '' : '/zh-CN'} ssrPath="/pricing">
          <PricingPage offer={pageOffer} />
        </Router>
      </SiteI18nProvider>
    );
    expect(html).toContain('demo-film-pricing');
    expect(html).toContain('src="/demo/demo-30s.mp4"');
    expect(html.indexOf('$29')).toBeLessThan(html.indexOf('demo-film'));
  });
}

test('the demo video and poster stay small', () => {
  const video = read('site/public/demo/demo-30s.mp4');
  const poster = read('site/public/demo/poster.webp');
  expect(video.byteLength).toBeLessThanOrEqual(600_000);
  expect(poster.byteLength).toBeLessThanOrEqual(100_000);
});

test('both READMEs link the poster to the demo video near the top', () => {
  for (const file of ['README.md', 'scripts/core-readme.md']) {
    const text = read(file).toString('utf8');
    expect(text).toContain(demo);
    expect(text.indexOf(demo)).toBeLessThan(text.indexOf('## Install'));
  }
});
