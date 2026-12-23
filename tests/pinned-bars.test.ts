import { afterEach, expect, test } from 'bun:test';
import { forgetBars, pinnedBottom, withKnownBars } from '../src/pinned-bars.ts';

const names = ['document', 'innerWidth', 'innerHeight'] as const;
const before = names.map((name) => ({
  name,
  value: Object.getOwnPropertyDescriptor(globalThis, name),
}));

afterEach(() => {
  for (const { name, value } of before)
    if (value) Object.defineProperty(globalThis, name, value);
    else Reflect.deleteProperty(globalThis, name);
});

test('the bars of the page are looked for after a scroll, not on every key', () => {
  let looks = 0;
  Object.assign(globalThis, {
    innerWidth: 1000,
    innerHeight: 800,
    document: {
      elementsFromPoint: (_x: number, y: number) => {
        if (y === 4) looks += 1;
        return [];
      },
    },
  });
  const root: HTMLElement = Object.assign(Object.create(null), {
    getBoundingClientRect: () => ({ left: 0, right: 1000 }),
  });
  const inFrame = () => withKnownBars(() => pinnedBottom(root, 0));
  // Keys and scrolled frames measure the bars found before.
  for (let frame = 0; frame < 5; frame++) inFrame();
  expect(looks).toBe(1);
  // The page has come to rest.
  forgetBars(root);
  inFrame();
  inFrame();
  expect(looks).toBe(2);
  // Opening a panel or a menu always looks again.
  pinnedBottom(root, 0);
  expect(looks).toBe(3);
});
