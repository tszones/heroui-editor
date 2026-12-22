import { describe, expect, test } from 'bun:test';

import {
  FLOATING_MOVE_THRESHOLD,
  movedBeyondThreshold,
  placeFloatingPanel,
} from '../src/floating-toolbar-position.ts';

const panel = { width: 240, height: 40 };
const viewport = { width: 1000, height: 800 };
const anchor = { top: 400, bottom: 420, left: 300, width: 200 };

describe('placeFloatingPanel position', () => {
  test('sits above the selection when there is room', () => {
    expect(placeFloatingPanel(anchor, panel, viewport)).toEqual({
      top: 352,
      left: 280,
    });
  });

  test('flips below when the host toolbar leaves no room above', () => {
    const placement = placeFloatingPanel(
      { ...anchor, top: 80, bottom: 100 },
      panel,
      { ...viewport, topInset: 60 }
    );
    expect(placement?.top).toBe(108);
  });

  test('hides instead of covering the selection when neither side fits', () => {
    const placement = placeFloatingPanel(
      { ...anchor, top: 80, bottom: 100 },
      panel,
      { width: 1000, height: 140, topInset: 60 }
    );
    expect(placement).toBeNull();
  });

  test('hides for a collapsed or empty selection', () => {
    expect(
      placeFloatingPanel({ ...anchor, width: 0 }, panel, viewport)
    ).toBeNull();
  });
});

describe('placeFloatingPanel horizontal clamp', () => {
  test('clamps to the left margin', () => {
    const placement = placeFloatingPanel(
      { ...anchor, left: 10, width: 20 },
      panel,
      viewport
    );
    expect(placement?.left).toBe(8);
  });

  test('clamps to the right margin', () => {
    const placement = placeFloatingPanel(
      { ...anchor, left: 960, width: 30 },
      panel,
      viewport
    );
    expect(placement?.left).toBe(viewport.width - panel.width - 8);
  });

  test('keeps a panel wider than the window at the margin', () => {
    const placement = placeFloatingPanel(
      { ...anchor, left: 10, width: 2000 },
      { width: 2000, height: 40 },
      viewport
    );
    expect(placement?.left).toBe(8);
  });
});

describe('movedBeyondThreshold', () => {
  test('treats showing and hiding as movement', () => {
    expect(movedBeyondThreshold(null, { top: 10, left: 10 })).toBe(true);
    expect(movedBeyondThreshold({ top: 10, left: 10 }, null)).toBe(true);
    expect(movedBeyondThreshold(null, null)).toBe(false);
  });

  test('ignores movement under the threshold on both axes', () => {
    expect(
      movedBeyondThreshold(
        { top: 100, left: 100 },
        { top: 100 + FLOATING_MOVE_THRESHOLD - 1, left: 100 }
      )
    ).toBe(false);
  });

  test('follows the selection past the threshold on either axis', () => {
    expect(
      movedBeyondThreshold(
        { top: 100, left: 100 },
        { top: 100 + FLOATING_MOVE_THRESHOLD, left: 100 }
      )
    ).toBe(true);
    expect(
      movedBeyondThreshold(
        { top: 100, left: 100 },
        { top: 100, left: 100 + FLOATING_MOVE_THRESHOLD }
      )
    ).toBe(true);
  });
});

describe('stable horizontal anchor', () => {
  const frame = { left: 100, width: 600 };

  test('keeps the panel centered on the editor frame across selections', () => {
    const narrow = placeFloatingPanel(
      { ...anchor, left: 120, width: 40, frame },
      panel,
      viewport
    );
    const wide = placeFloatingPanel(
      { ...anchor, left: 250, width: 360, frame },
      panel,
      viewport
    );
    expect(narrow?.left).toBe(280);
    expect(wide?.left).toBe(280);
  });

  test('keeps the frame-centered panel inside the frame and viewport', () => {
    const placement = placeFloatingPanel(
      { ...anchor, left: 110, width: 20, frame: { left: 20, width: 400 } },
      panel,
      viewport
    );
    expect(placement?.left).toBe(100);
    expect(placement?.left).toBeGreaterThanOrEqual(20);
    expect((placement?.left ?? 0) + panel.width).toBeLessThanOrEqual(420);
  });
});
