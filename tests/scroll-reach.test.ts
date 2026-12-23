import { afterEach, beforeEach, expect, test } from 'bun:test';
import { pinnedBottom, withKnownBars } from '../src/pinned-bars.ts';
import { followScroll, watchReach } from '../src/scroll-reach.ts';

/** As much of an element as the code under test looks at. */
class Box {
  constructor(
    public top: number,
    public height: number,
    readonly inside: Box[] = []
  ) {}
  parentElement = null;
  getBoundingClientRect = () => ({
    ...{ top: this.top, height: this.height, bottom: this.top + this.height },
    ...{ left: 0, right: 390 },
  });
  contains = (other: unknown): boolean =>
    other === this || this.inside.some((box) => box.contains(other));
  closest = () => null;
}
const asElement = (box: Box): HTMLElement =>
  Object.assign(Object.create(null), box);

let isTouch = false;
let searches = 0;
let bars: Box[] = [];
let restore = () => {};

beforeEach(() => {
  isTouch = false;
  searches = 0;
  bars = [];
  const page = Object.assign(new EventTarget(), {
    innerHeight: 800,
    matchMedia: () => ({ matches: isTouch }),
  });
  const globals = {
    window: page,
    document: {
      elementsFromPoint: () => {
        searches += 1;
        return bars;
      },
    },
    Node: Box,
    innerWidth: 390,
    innerHeight: 800,
    getComputedStyle: () => ({ position: 'fixed' }),
  };
  const before = Object.keys(globals).map(
    (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const
  );
  Object.assign(globalThis, globals);
  restore = () => {
    for (const [name, descriptor] of before) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  };
});
afterEach(() => restore());

const scrollOf = (target: Box): Event =>
  Object.assign(Object.create(null), { type: 'scroll', target });

test('a panel moves along with its container when the page scrolls', () => {
  const text = new Box(120, 200);
  const box = new Box(100, 300, [text]);
  const page = new Box(0, 9000, [box]);
  const reaches = watchReach(() => asElement(box));
  expect(reaches(scrollOf(page))).toBe(false);
  // The document inside the container moves under the panel.
  expect(reaches(scrollOf(text))).toBe(true);
  // Without a container the panel stays where it is while the page moves.
  expect(watchReach(() => null)(scrollOf(page))).toBe(true);
});

test('on a touch screen only the lower edge of the window matters', () => {
  isTouch = true;
  const box = new Box(900, 300);
  const page = new Box(0, 9000, [box]);
  const reaches = watchReach(() => asElement(box));
  reaches(scrollOf(page));
  const answers = [850, 700, 650, 400, 350, -600].map((top) => {
    box.top = top;
    return reaches(scrollOf(page));
  });
  // Still below, coming in, coming in, all of it shown, and on from there.
  const later = 'at-rest';
  expect(answers).toEqual([false, later, later, later, false, false]);
});

test('a scroll looks for the bar of the host once, and again at rest', async () => {
  const root = asElement(new Box(0, 5000));
  const header = new Box(0, 64);
  bars = [header];
  const events = new AbortController();
  let bottom = 0;
  followScroll({
    root: () => root,
    isMovedBy: () => true,
    follow: () => {
      bottom = withKnownBars(() => pinnedBottom(root, 0));
    },
    signal: events.signal,
  });
  const scroll = () => window.dispatchEvent(new Event('scroll'));
  scroll();
  const once = searches;
  // The bar gets lower while the page moves.
  header.height = 40;
  scroll();
  scroll();
  expect({ bottom, searches }).toEqual({ bottom: 40, searches: once });
  bars = [];
  await Bun.sleep(400);
  expect({ bottom, searches }).toEqual({ bottom: 0, searches: once * 2 });
  events.abort();
  // A jump to a heading may bring a bar in, so it always looks for itself.
  bars = [header];
  expect(pinnedBottom(root, 0)).toBe(40);
});
