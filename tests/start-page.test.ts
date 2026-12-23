import { afterEach, expect, test } from 'bun:test';

const real = globalThis.window;
const setWindow = (value: unknown) =>
  Object.defineProperty(globalThis, 'window', {
    value,
    configurable: true,
    writable: true,
  });
afterEach(() => void setWindow(real));

test('only a move inside the site starts a page at its top', async () => {
  const jumps: unknown[] = [];
  const view = Object.assign(new EventTarget(), {
    scrollTo: (to: unknown) => void jumps.push(to),
  });
  setWindow(view);
  const address = '../site/lib/start-page.ts?fresh';
  const { startAtTop } = (await import(
    address
  )) as typeof import('../site/lib/start-page.ts');

  // The page the site was opened with: a visitor may have scrolled already.
  startAtTop();
  expect(jumps).toEqual([]);

  view.dispatchEvent(new Event('pushState'));
  startAtTop();
  expect(jumps).toEqual([{ top: 0, behavior: 'instant' }]);
});
