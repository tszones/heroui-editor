import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { date } from '../site/registry/inline-date.tsx';
import { now, shortDate } from '../site/registry/inline-date-words.tsx';
import { rating } from '../site/registry/inline-rating.tsx';

const nothing = () => {};

// Somebody who speaks to click says what is on the screen (WCAG 2.5.3).
test('the name of a date has the words it shows', () => {
  const today = now();
  for (const lang of ['en', 'zh-CN'])
    for (const days of [-400, -10, -1, 0, 1, 2, 6, 40, 400]) {
      const day = today.add({ days });
      const name = date.toName?.({ date: `${day}`, look: 'day' }, lang);
      expect(name).toContain(shortDate(day, days, lang, today.year));
    }
});

test('the name of a rating in numbers has the numbers', () => {
  const { Control } = rating;
  if (!Control) throw new Error('A rating has a control');
  for (const value of [0, 3, 5]) {
    const html = renderToStaticMarkup(
      <Control
        data={{ value, look: 'number' }}
        lang="en"
        update={nothing}
        open={nothing}
      />
    );
    const name = /aria-label="([^"]+)"/.exec(html)?.[1];
    const words = html.replace(/<[^>]+>/g, '').trim();
    expect(words).toMatch(/\/5$/);
    expect(name).toContain(words);
  }
});
