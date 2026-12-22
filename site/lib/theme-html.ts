import { accountRoutes } from './account-routes.ts';
import { DEFAULT_DESIGN_SYSTEM } from './design-system-config.ts';
import { deferredThemes } from './pro-themes.ts';
import { THEME_NAMED_CLASSES, THEME_PRESETS } from './theme.ts';

const PRESETS_TOKEN = '__HEROUI_THEME_PRESETS__';
const NAMED_TOKEN = '__HEROUI_THEME_NAMED_CLASSES__';
const DEFERRED_TOKEN = '__HEROUI_DEFERRED_THEMES__';
const DESIGN_SYSTEM_TOKEN = '__HEROUI_DESIGN_SYSTEM_DEFAULT__';
const ACCOUNT_ROUTES_TOKEN = '__HEROUI_ACCOUNT_ROUTES__';

/** Expand theme bootstrap placeholders in index.html and 404.html. */
export function renderThemeHtml(source: string): string {
  return source
    .replaceAll(PRESETS_TOKEN, JSON.stringify([...THEME_PRESETS]))
    .replaceAll(NAMED_TOKEN, JSON.stringify([...THEME_NAMED_CLASSES]))
    .replaceAll(DEFERRED_TOKEN, JSON.stringify(deferredThemes))
    .replaceAll(ACCOUNT_ROUTES_TOKEN, JSON.stringify(accountRoutes))
    .replaceAll(
      DESIGN_SYSTEM_TOKEN,
      JSON.stringify(DEFAULT_DESIGN_SYSTEM ?? 'default')
    );
}
