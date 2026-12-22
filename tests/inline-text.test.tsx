import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { InlineText } from '../site/components/inline-text.tsx';

function render(text: string) {
  return renderToStaticMarkup(
    <Router ssrPath="/zh-CN" base="/zh-CN">
      <InlineText text={text} />
    </Router>
  );
}

test('page links keep the current language', () => {
  expect(render('[Pricing](/pricing)')).toContain('href="/zh-CN/pricing"');
});

test('static files are linked without a language prefix', () => {
  expect(render('[Notices](/licenses/NOTICE.txt)')).toContain(
    'href="/licenses/NOTICE.txt"'
  );
});
