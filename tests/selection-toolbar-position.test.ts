import { expect, test } from 'bun:test';
import {
  type PlacementInput,
  placeSelectionToolbar,
} from '../src/selection-toolbar-geometry.ts';
import { readVisibleArea } from '../src/selection-toolbar-measure.ts';

const rect = (top: number, height: number) =>
  ({
    ...{ top, height, bottom: top + height, y: top },
    ...{ left: 300, width: 200, right: 500, x: 300 },
  }) as DOMRect;
const base: PlacementInput = {
  placement: 'auto',
  align: 'center',
  rect: rect(420, 24),
  panel: { width: 240, height: 40 },
  area: { top: 400, bottom: 520, left: 0, right: 1000 },
  ceiling: 0,
  frame: rect(400, 100),
  gap: 8,
  rtl: false,
};

/** Top of the space for a toolbar when the document starts at 400. */
function topOfSpace(overflowY: string) {
  const scroller = {
    getBoundingClientRect: () => rect(400, 900),
    parentElement: null,
  };
  const root: HTMLElement = Object.assign(Object.create(null), {
    ...scroller,
    closest: () => scroller,
  });
  const page = {
    document: { elementsFromPoint: () => [], querySelector: () => null },
    window: { innerWidth: 1000, innerHeight: 800 },
    innerWidth: 1000,
    innerHeight: 800,
    getComputedStyle: () => ({ overflowY }),
  };
  const before = new Map(
    Object.keys(page).map((name) => [
      name,
      Object.getOwnPropertyDescriptor(globalThis, name),
    ])
  );
  Object.assign(globalThis, page);
  try {
    return readVisibleArea(root, null).top;
  } finally {
    for (const [name, descriptor] of before) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
}

test('the first line of a document that scrolls with the page has room above', () => {
  expect(topOfSpace('visible')).toBe(0);
  expect(topOfSpace('auto')).toBe(400);
});

test('the toolbar stays off the selected words at the end of the window', () => {
  // A short scrolling editor down there has room on neither side.
  const last = {
    ...base,
    rect: rect(480, 24),
    area: { ...base.area, top: 470 },
  };
  const { top, side } = placeSelectionToolbar(last);
  expect({ bottom: top + 40, side }).toEqual({ bottom: 472, side: 'above' });
  // Room below comes first, and a fixed bar of the host is never covered.
  expect(placeSelectionToolbar(base).side).toBe('below');
  expect(placeSelectionToolbar({ ...last, ceiling: 460 }).top).toBe(478);
});
