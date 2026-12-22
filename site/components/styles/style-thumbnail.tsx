import type { ToolbarStyleId } from '../../lib/component-styles.ts';

/** x, y, width, height, and whether it is the strongest mark. */
type Mark = [number, number, number, number, 1?];

const row = (y: number, xs: number[], size = 5): Mark[] =>
  xs.map((x) => [x, y, size, size]);

/** Panel first, then the marks inside it. Units match the 96 × 56 view box. */
const drawings: Record<ToolbarStyleId, { panel: Mark; marks: Mark[] }> = {
  'selection-toolbar-standard': {
    panel: [6, 12, 84, 15],
    marks: [[11, 17, 22, 5, 1], ...row(17, [40, 49, 58, 70, 79])],
  },
  'selection-toolbar-icon-menus': {
    panel: [12, 8, 64, 13],
    marks: [[16, 12, 5, 5, 1], ...row(12, [26, 35, 44, 53, 62])],
  },
  'selection-toolbar-two-row': {
    panel: [14, 4, 68, 25],
    marks: [
      [18, 8, 60, 7],
      ...row(19, [19, 28, 37, 46]),
      [60, 19, 5, 5, 1],
      [69, 19, 5, 5, 1],
    ],
  },
  'selection-toolbar-inverse': {
    panel: [26, 12, 44, 13, 1],
    marks: row(16, [31, 40, 50, 59]),
  },
  'selection-toolbar-review': {
    panel: [8, 11, 80, 16],
    marks: [[12, 15, 30, 8, 1], ...row(16, [50, 59, 68, 77], 6)],
  },
  'selection-toolbar-side-rail': {
    panel: [78, 5, 13, 46],
    marks: [
      [82, 9, 5, 5, 1],
      [82, 18, 5, 5],
      [82, 27, 5, 5],
      [82, 36, 5, 5],
    ],
  },
  'selection-toolbar-bottom-bar': {
    panel: [0, 42, 96, 14],
    marks: [[10, 46, 6, 6, 1], ...row(46, [28, 46, 64, 80], 6)],
  },
  'selection-toolbar-minimal': {
    panel: [62, 38, 12, 12, 1],
    marks: [[66, 42, 4, 4]],
  },
};

/** The outline of a toolbar and where it sits next to the selected words. */
export function StyleThumbnail({ id }: { id: ToolbarStyleId }) {
  const { panel, marks } = drawings[id];
  const [x, y, width, height, solid] = panel;
  const rounded = Math.min(width, height) / (id.endsWith('bar') ? 99 : 3.2);
  return (
    <svg viewBox="0 0 96 56" aria-hidden="true" className="style-thumbnail">
      <rect className="thumb-text" x="8" y="33" width="60" height="4" rx="2" />
      <rect className="thumb-text" x="8" y="43" width="38" height="4" rx="2" />
      <rect
        className="thumb-selection"
        x="30"
        y="30.5"
        width="34"
        height="9"
        rx="2"
      />
      <rect
        className={solid ? 'thumb-solid' : 'thumb-panel'}
        x={x}
        y={y}
        width={width}
        height={height}
        rx={rounded}
      />
      {marks.map(([left, top, w, h, strong]) => (
        <rect
          key={`${left}-${top}`}
          className={
            solid ? 'thumb-knockout' : strong ? 'thumb-strong' : 'thumb-mark'
          }
          x={left}
          y={top}
          width={w}
          height={h}
          rx="1.5"
        />
      ))}
    </svg>
  );
}
