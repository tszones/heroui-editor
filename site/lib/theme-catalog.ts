import {
  THEME_TOKEN_ORDER,
  type ThemeTokenMap,
  type ThemeTokenMode,
} from './theme-token-defs.ts';
import { formatOklch } from './theme-token-scale.ts';
import { defaultTokenValue } from './theme-token-values.ts';

export type ThemeCatalog = Record<
  string,
  Record<ThemeTokenMode, ThemeTokenMap>
>;

const LAB =
  /\blab\(\s*([^\s)]+)%\s+([^\s)]+)\s+([^\s)/]+)(?:\s*\/\s*([^)]+))?\)/g;
const VARIABLE = /var\((--[\w-]+)(?:,\s*([^()]*))?\)/g;

/** CIE Lab (D50) to OKLCH, so every value can be read by the sliders. */
export function labToOklch(l: number, a: number, b: number) {
  const fy = (l + 16) / 116;
  const cube = (f: number) =>
    f ** 3 > 216 / 24389 ? f ** 3 : (116 * f - 16) / (24389 / 27);
  const x = (cube(fy + a / 500) * 0.3457) / 0.3585;
  const y = cube(fy);
  const z = (cube(fy - b / 200) * (1 - 0.3457 - 0.3585)) / 0.3585;
  // Bradford adaptation from D50 to D65.
  const X =
    0.955473421488075 * x - 0.02309845494876471 * y + 0.06325924320057072 * z;
  const Y =
    -0.0283697093338637 * x + 1.0099953980813041 * y + 0.021041441191917323 * z;
  const Z =
    0.012314014864481998 * x - 0.020507649298898964 * y + 1.330365926242124 * z;
  const L = Math.cbrt(
    0.819022437996703 * X + 0.3619062600528904 * Y - 0.1288737815209879 * Z
  );
  const M = Math.cbrt(
    0.0329836539323885 * X + 0.9292868615863434 * Y + 0.0361446663506424 * Z
  );
  const S = Math.cbrt(
    0.0481771893596242 * X + 0.2642395317527308 * Y + 0.6335478284694309 * Z
  );
  const lightness =
    0.210454268309314 * L + 0.7936177747023054 * M - 0.0040720430116193 * S;
  const u =
    1.9779985324311684 * L - 2.4285922420485799 * M + 0.450593709617411 * S;
  const v =
    0.0259040424655478 * L + 0.7827717124575296 * M - 0.8086757549230774 * S;
  const chroma = Math.hypot(u, v);
  // A grey has no hue; the rounding left over from the conversion is not one.
  const hue = chroma < 0.0005 ? 0 : (Math.atan2(v, u) * 180) / Math.PI;
  return { l: lightness, c: chroma, h: hue };
}

function readable(value: string): string {
  return value.replace(LAB, (_, l, a, b, alpha) => {
    const color = labToOklch(Number(l), Number(a), Number(b));
    return formatOklch(
      color.l,
      color.c,
      color.h,
      alpha === undefined ? undefined : Number.parseFloat(alpha)
    );
  });
}

/**
 * The variables the theme page edits, for one theme. References to any other
 * variable are written out, so copied CSS does not depend on the theme file.
 */
export function editableTokens(
  tokens: ReadonlyMap<string, string>,
  mode: ThemeTokenMode
): ThemeTokenMap {
  const known = new Set(THEME_TOKEN_ORDER);
  const expand = (value: string, depth = 0): string =>
    value.replace(VARIABLE, (whole, name: string, fallback?: string) => {
      if (known.has(name)) return whole;
      const next = tokens.get(name) ?? fallback;
      return next === undefined || depth > 8 ? whole : expand(next, depth + 1);
    });
  return Object.fromEntries(
    THEME_TOKEN_ORDER.map((name) => {
      const value = tokens.get(name);
      return [
        name,
        value === undefined
          ? defaultTokenValue(mode, name)
          : readable(expand(value)).replace(/\s+/g, ' '),
      ];
    })
  );
}
