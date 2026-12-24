import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  LandingFilm,
  landingPoster,
} from '../site/components/landing/landing-film.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { messages } from '../site/i18n/messages/index.ts';

for (const locale of ['en', 'zh-CN'] as const) {
  test(`${locale}: the product film opens from a cover and waits to load its video`, () => {
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/">
        <LandingFilm />
      </SiteI18nProvider>
    );
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain(messages[locale].poster.play);
    expect(html).toContain(`src="${landingPoster}"`);
    expect(html).toMatch(/<dialog[^>]*aria-label=/);
    expect(html).not.toMatch(/<dialog[^>]*\sopen(?:\s|=|>)/);
    expect(html).toMatch(/<video[^>]*preload="none"/);
    expect(html).not.toMatch(/<video[^>]*\ssrc=/);
    expect(html).not.toMatch(/<video[^>]*\sautoplay/);
    expect(html).toContain(messages[locale].poster.closeVideo);
    expect(html).toContain(messages[locale].poster.fullscreen);
    expect(html).toContain(messages[locale].poster.seek);
  });
}

test('the local cover remains below 100 KB', () => {
  const poster = readFileSync(
    new URL('../site/public/demo/landing-poster.webp', import.meta.url)
  );
  expect(poster.byteLength).toBeLessThan(100_000);
});
