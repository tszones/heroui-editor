import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ModeOptions,
  PresetOptions,
} from '../site/components/theme-options.tsx';

test('theme choices expose eleven official palettes and appearance remains a separate control', () => {
  const html = renderToStaticMarkup(
    <>
      <PresetOptions name="preset" preset="glass" />
      <ModeOptions name="mode" mode="system" />
    </>
  );
  for (const preset of [
    'default',
    'sky',
    'lavender',
    'mint',
    'netflix',
    'uber',
    'spotify',
    'coinbase',
    'airbnb',
    'discord',
    'rabbit',
  ]) {
    expect(html).toContain(`value="${preset}"`);
    expect(html).toContain(`data-preset="${preset}"`);
  }
  expect(html).toContain('checked=""');
  expect(html).toContain('Sky');
  expect(html).not.toContain('value="glass"');
  expect(html).toContain('Light');
  expect(html).toContain('Dark');
  expect(html).toContain('System');
  expect(html).not.toContain('theme-option-check');
  expect(html).not.toContain('Applies to the site');
});
