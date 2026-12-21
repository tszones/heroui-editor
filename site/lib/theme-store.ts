/**
 * Public theme facade. Import, preset, and mode transitions live in
 * `theme-module.ts`; this path stays stable for existing callers.
 */
export {
  getThemeServerSnapshot,
  getThemeSnapshot,
  importTheme,
  prepareTheme,
  selectPreset,
  subscribeTheme,
  switchMode,
  updateTheme,
} from './theme-module.ts';
