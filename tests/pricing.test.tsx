import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { freeBlocks, proPreviews } from '../site/lib/block-catalog.ts';
import { PricingPage } from '../site/pages/pricing.tsx';

function renderPricing() {
  return renderToStaticMarkup(
    <Router ssrPath="/pricing">
      <PricingPage />
    </Router>
  );
}

test('pricing links to each demo under the correct offer', () => {
  const [core, pro] = renderPricing().split('Blocks Pro</h2>');
  expect(core).toContain('Editor core');
  for (const entry of freeBlocks) {
    expect(core).toContain('href="/blocks/' + entry.id + '"');
  }
  for (const entry of proPreviews) {
    expect(pro).toContain('href="/blocks/' + entry.id + '"');
    expect(pro).toContain(entry.planned);
  }
});

test('Core stays free and Blocks Pro costs $29 once per developer', () => {
  const html = renderPricing();
  const [core, pro] = html.split('Blocks Pro</h2>');
  expect(core).toContain('Free');
  expect(core).toContain('href="/docs/source-registry"');
  expect(pro).toContain('12 months of updates');
  expect(pro.match(/\$\d+/g)).toEqual(['$29']);
  expect(pro).toContain('one-time payment per developer');
  expect(html).toContain('No automatic renewal');
});

test('previews have no purchase or download action', () => {
  const html = renderPricing();
  expect(html).toContain('Preview only');
  expect(html).not.toMatch(/<form|<button| download=/);
  const destinations = Array.from(
    html.matchAll(/href="([^"]+)"/g),
    (match) => match[1]
  );
  for (const href of destinations)
    expect(href).toMatch(/^\/(docs\/source-registry$|blocks\/)/);
});
