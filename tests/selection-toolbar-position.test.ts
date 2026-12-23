import { expect, test } from 'bun:test';
import {
  type PlacementInput,
  placeSelectionToolbar,
} from '../src/selection-toolbar-geometry.ts';
import { readPlacementInput } from '../src/selection-toolbar-measure.ts';
import { readVisibleArea } from '../src/window-area.ts';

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

/** Runs `read` with these globals in place of a browser. */
function inPage<T>(page: Record<string, unknown>, read: () => T): T {
  const before = new Map(
    Object.keys(page).map((name) => [
      name,
      Object.getOwnPropertyDescriptor(globalThis, name),
    ])
  );
  Object.assign(globalThis, page);
  try {
    return read();
  } finally {
    for (const [name, descriptor] of before) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
}

const element = (values: object): HTMLElement =>
  Object.assign(Object.create(null), values);

/** Top of the space for a toolbar when the document starts at 400. */
function topOfSpace(overflowY: string) {
  const scroller = {
    getBoundingClientRect: () => rect(400, 900),
    parentElement: null,
  };
  const root = element({
    ...scroller,
    closest: (selector: string) =>
      selector === '[data-editor-scroll]' ? scroller : null,
  });
  const page = {
    document: { elementsFromPoint: () => [], querySelector: () => null },
    window: { innerWidth: 1000, innerHeight: 800 },
    innerWidth: 1000,
    innerHeight: 800,
    getComputedStyle: () => ({ overflowY }),
  };
  return inPage(page, () => readVisibleArea(root, null).top);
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

test('a toolbar inside a container never searches the page for a header', () => {
  // It is placed on every frame of a scroll, and that search is slow.
  let searches = 0;
  const page = {
    document: {
      elementsFromPoint: () => {
        searches += 1;
        return [];
      },
    },
    window: {
      innerWidth: 390,
      innerHeight: 800,
      scrollX: 0,
      scrollY: 0,
      visualViewport: { pageTop: 0, pageLeft: 0, width: 390, height: 500 },
      matchMedia: () => ({ matches: true }),
    },
    innerWidth: 390,
    innerHeight: 800,
    DOMRect: class {},
    getComputedStyle: () => ({ direction: 'ltr' }),
  };
  const bottomIn = (top: number) => {
    const container = element({
      getBoundingClientRect: () => rect(top, 300),
      clientLeft: 0,
      clientTop: 0,
    });
    const root = element({
      getBoundingClientRect: () => rect(top, 300),
      closest: () => null,
    });
    const panel = element({ offsetWidth: 240, offsetHeight: 40 });
    const options = { container, placement: 'auto', align: 'center' } as const;
    return inPage(
      page,
      () => readPlacementInput(options, root, panel, rect(top, 24)).area.bottom
    );
  };
  // Whole container shown, cut off by the keyboard, still below the screen.
  expect([bottomIn(100), bottomIn(350), bottomIn(600)]).toEqual([
    300, 150, 300,
  ]);
  expect(searches).toBe(0);
});
