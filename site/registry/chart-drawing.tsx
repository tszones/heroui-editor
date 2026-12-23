import type { BlockHtmlProps } from 'heroui-editor/extend';

export type ChartKind = 'bar' | 'line' | 'pie';
export interface ChartData {
  kind: ChartKind;
  /** The first row names the series, the first column names the points. */
  cells: string[][];
}

/** Shades of the theme's own color, so a chart fits every theme. */
const tones = [
  'var(--accent)',
  'color-mix(in oklab, var(--accent) 50%, white)',
  'var(--muted)',
  'color-mix(in oklab, var(--accent) 65%, black)',
  'color-mix(in oklab, var(--accent) 25%, var(--surface))',
  'color-mix(in oklab, var(--muted) 45%, var(--surface))',
];
const toneOf = (index: number) => tones[index % tones.length];

/** `1,5` and `1.234,5` have a comma before the decimals. `1,234` alone has not. */
const decimalComma = /(^|\D)0,\d|\.\d{3},\d|,(\d{1,2}|\d{4,})(?![\d,])/;

/** A number as people write it, with its currency or percent sign. */
function readNumber(cell: string, isComma: boolean): number | null {
  const text = cell
    .replace(/[\s'’%\p{Sc}]/gu, '')
    .replace(/^−/, '-')
    .replace(/，/g, ',');
  const plain = isComma
    ? text.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
    : text.replace(/,/g, '');
  const value = Number(plain);
  return plain && Number.isFinite(value) ? value : null;
}
const show = (value: number) =>
  value.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** Every cell is a text, also in a document that somebody else wrote. */
export function cellsOf({ cells }: Pick<ChartData, 'cells'>): string[][] {
  const rows: unknown[] = Array.isArray(cells) ? cells : [];
  return rows.map((row) =>
    Array.isArray(row)
      ? row.map((cell) => (typeof cell === 'string' ? cell : ''))
      : []
  );
}

function read(data: ChartData) {
  const [names = [], ...rows] = cellsOf(data);
  const isComma = rows.some((row) =>
    row.slice(1).some((cell) => decimalComma.test(cell))
  );
  const points = rows
    .map(([label = '', ...values]) => ({
      label,
      values: values.map((cell) => readNumber(cell, isComma)),
    }))
    .filter(({ label, values }) => label || values.some((v) => v !== null));
  return { series: names.slice(1), points };
}
type Drawing = ReturnType<typeof read>;

/** Round steps from zero to the largest number. */
function scaleOf({ points }: Drawing, height = 200) {
  const values = points.flatMap((point) => point.values.map((v) => v ?? 0));
  const [min, max] = [Math.min(0, ...values), Math.max(0, ...values)];
  const rough = (max - min || 1) / 4;
  const size = 10 ** Math.floor(Math.log10(rough));
  const step = size * ([1, 2, 5].find((n) => n * size >= rough) ?? 10);
  const [low, high] = [Math.floor(min / step), Math.ceil(max / step) || 1];
  const ticks = Array.from(Array(high - low + 1), (_, i) => (low + i) * step);
  const y = (value: number) =>
    height * (1 - (value / step - low) / (high - low));
  return { ticks, y, height };
}

function Marks({ kind, drawing }: { kind: ChartKind; drawing: Drawing }) {
  const { series, points } = drawing;
  const { ticks, y, height } = scaleOf(drawing);
  const x = (index: number) => ((index + 0.5) / points.length) * 100;
  const wide = `min(24px, ${70 / points.length / series.length}%)`;
  const isLabeled = series.length === 1 && points.length <= 12;
  return (
    <svg aria-hidden="true" width="100%" height={height} overflow="visible">
      {ticks.map((tick) => (
        <line
          key={tick}
          x2="100%"
          y1={y(tick)}
          y2={y(tick)}
          stroke={tick ? 'var(--separator)' : 'var(--border)'}
        />
      ))}
      {points.map(({ label, values }, at) =>
        values.map((value, row) => {
          if (value === null) return null;
          const next = points[at + 1]?.values[row] ?? null;
          const isLast = at === points.length - 1;
          return (
            <g key={`${at}-${row}`} fill={toneOf(row)} stroke={toneOf(row)}>
              <title>{[label, series[row], show(value)].join(' · ')}</title>
              {kind === 'bar' ? (
                <rect
                  stroke="none"
                  y={Math.min(y(0), y(value))}
                  height={Math.abs(y(0) - y(value))}
                  style={{
                    x: `calc(${x(at)}% + ${row - series.length / 2} * (${wide} + 2px))`,
                    width: wide,
                    clipPath: `inset(0 round ${value < 0 ? '0 0 4px 4px' : '4px 4px 0 0'})`,
                  }}
                />
              ) : (
                <>
                  {next === null ? null : (
                    <line
                      x1={`${x(at)}%`}
                      x2={`${x(at + 1)}%`}
                      y1={y(value)}
                      y2={y(next)}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  )}
                  <circle cx={`${x(at)}%`} cy={y(value)} r="4" />
                  <circle cx={`${x(at)}%`} cy={y(value)} r="14" opacity="0" />
                </>
              )}
              {isLabeled && (kind === 'bar' || isLast) ? (
                <text
                  x={`${x(at)}%`}
                  y={y(value) + (value < 0 ? 18 : -8)}
                  className="fill-foreground stroke-none text-xs tabular-nums [text-anchor:middle]"
                >
                  {show(value)}
                </text>
              ) : null}
            </g>
          );
        })
      )}
    </svg>
  );
}

/** Shares of the first series, with a small gap between them. */
function Pie({ points }: Drawing) {
  const values = points.map((point) => Math.max(0, point.values[0] ?? 0));
  const all = values.reduce((sum, value) => sum + value, 0) || 1;
  const shares = values.map((value) => (value / all) * 100);
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
      <svg aria-hidden="true" width="180" height="180" viewBox="0 0 36 36">
        {shares.map((share, at) => (
          <circle
            key={at}
            r="14"
            cx="18"
            cy="18"
            fill="none"
            pathLength="100"
            stroke={toneOf(at)}
            strokeWidth="7"
            strokeDasharray={`${Math.max(0, share - 0.8)} 100`}
            strokeDashoffset={-shares.slice(0, at).reduce((a, b) => a + b, 0)}
            transform="rotate(-90 18 18)"
          />
        ))}
      </svg>
      <Legend
        names={points.map(({ label }) => label)}
        notes={shares.map((share) => `${Math.round(share)}%`)}
      />
    </div>
  );
}

function Legend({ names, notes }: { names: string[]; notes?: string[] }) {
  return (
    <div
      aria-hidden="true"
      className={`flex gap-x-5 gap-y-1.5 text-sm ${notes ? 'flex-col' : 'mt-3 flex-wrap'}`}
    >
      {names.map((name, at) => (
        <span key={at} className="flex items-center gap-2">
          <span
            className="size-2.5 shrink-0 rounded-xs"
            style={{ background: toneOf(at) }}
          />
          {name}
          <span className="ms-auto ps-3 text-muted tabular-nums">
            {notes?.[at]}
          </span>
        </span>
      ))}
    </div>
  );
}

function Plot({ kind, drawing }: { kind: ChartKind; drawing: Drawing }) {
  return (
    <div dir="ltr" aria-hidden="true" className="flex gap-3 text-xs text-muted">
      <div className="-my-2 flex h-54 shrink-0 flex-col-reverse justify-between text-end tabular-nums">
        {scaleOf(drawing).ticks.map((tick) => (
          <span key={tick}>{show(tick)}</span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <Marks kind={kind} drawing={drawing} />
        <div className="mt-2 grid auto-cols-fr grid-flow-col text-center">
          {drawing.points.map(({ label }, at) => (
            <span key={at} className="truncate px-0.5">
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The drawing, and the same numbers as a table for screen readers. */
export function Chart({ data, children }: BlockHtmlProps<ChartData>) {
  const drawing = read(data);
  return (
    <figure className="relative m-0">
      <figcaption className="mb-5 font-medium">{children}</figcaption>
      {data.kind === 'pie' ? (
        <Pie {...drawing} />
      ) : (
        <Plot kind={data.kind} drawing={drawing} />
      )}
      {data.kind !== 'pie' && drawing.series.length > 1 ? (
        <Legend names={drawing.series} />
      ) : null}
      <div className="sr-only">
        <table>
          <tbody>
            {cellsOf(data).map((row, y) => (
              <tr key={y}>
                {row.map((cell, x) => {
                  const Cell = cell && !(x && y) ? 'th' : 'td';
                  return <Cell key={x}>{cell}</Cell>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
