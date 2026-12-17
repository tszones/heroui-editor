import { DEFAULT_DESIGN_SYSTEM } from './design-system-config.ts';
import { THEME_NAMED_CLASSES, THEME_PRESETS } from './theme.ts';

const PRESETS_TOKEN = '__HEROUI_THEME_PRESETS__';
const NAMED_TOKEN = '__HEROUI_THEME_NAMED_CLASSES__';
const DESIGN_SYSTEM_TOKEN = '__HEROUI_DESIGN_SYSTEM_DEFAULT__';

/** Expand theme bootstrap placeholders in index.html and 404.html. */
export function renderThemeHtml(source: string): string {
  return source
    .replaceAll(PRESETS_TOKEN, JSON.stringify([...THEME_PRESETS]))
    .replaceAll(NAMED_TOKEN, JSON.stringify([...THEME_NAMED_CLASSES]))
    .replaceAll(
      DESIGN_SYSTEM_TOKEN,
      JSON.stringify(DEFAULT_DESIGN_SYSTEM ?? 'default')
    );
}
