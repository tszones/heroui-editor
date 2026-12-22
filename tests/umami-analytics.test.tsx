import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  UmamiAnalytics,
  umamiConfig,
} from '../site/components/umami-analytics.tsx';

test('renders the Umami script only in production with both public values', () => {
  const html = renderToStaticMarkup(
    <UmamiAnalytics
      production
      visitor
      scriptUrl="https://umami.example.test/script.js"
      websiteId="fixture-website-id"
    />
  );
  expect(html).toContain('<script async');
  expect(html).toContain('data-website-id="fixture-website-id"');
  expect(html).toContain('src="https://umami.example.test/script.js"');
  // One-time account links carry their token in the hash.
  expect(html).toContain('data-exclude-hash="true"');
  expect(html).toContain('data-before-send="cleanVisit"');
});

test('a prerendered page has no script, our own code adds it later', () => {
  const html = renderToStaticMarkup(
    <UmamiAnalytics
      production
      scriptUrl="https://umami.example.test/script.js"
      websiteId="fixture-website-id"
    />
  );
  expect(html).toBe('');
});

test('leaves out local copies and automated browsers', () => {
  const html = renderToStaticMarkup(
    <UmamiAnalytics
      production
      visitor={false}
      scriptUrl="https://umami.example.test/script.js"
      websiteId="fixture-website-id"
    />
  );
  expect(html).toBe('');
});

test('omits the Umami script outside production or with incomplete config', () => {
  expect(
    renderToStaticMarkup(
      <UmamiAnalytics
        visitor
        production={false}
        scriptUrl="https://umami.example.test/script.js"
        websiteId="fixture-website-id"
      />
    )
  ).toBe('');
  expect(
    renderToStaticMarkup(
      <UmamiAnalytics
        production
        visitor
        scriptUrl="https://umami.example.test/script.js"
      />
    )
  ).toBe('');
  expect(
    renderToStaticMarkup(
      <UmamiAnalytics production visitor websiteId="fixture-website-id" />
    )
  ).toBe('');
  expect(
    renderToStaticMarkup(
      <UmamiAnalytics
        production
        visitor
        scriptUrl="   "
        websiteId="fixture-website-id"
      />
    )
  ).toBe('');
});

test('umamiConfig trims values and rejects development or blank config', () => {
  expect(
    umamiConfig(
      ' https://umami.example.test/script.js ',
      ' fixture-website-id ',
      true
    )
  ).toEqual({
    scriptUrl: 'https://umami.example.test/script.js',
    websiteId: 'fixture-website-id',
  });
  expect(
    umamiConfig(
      'https://umami.example.test/script.js',
      'fixture-website-id',
      false
    )
  ).toBeNull();
  expect(umamiConfig('', 'fixture-website-id', true)).toBeNull();
  expect(
    umamiConfig('https://umami.example.test/script.js', '', true)
  ).toBeNull();
});
