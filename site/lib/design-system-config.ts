/**
 * Default HeroUI Design System / Pro theme name for the site.
 *
 * Leave `null` for the official HeroUI default theme. Set a name such as
 * `"glass"`, `"brutalism"`, or `"mouve"` after importing its official CSS
 * (for example in `site/design-system.css`) to activate `<name>-light` and
 * `<name>-dark` on `<html>`. It can be overridden at runtime with
 * `?design-system=<name>`, `localStorage["heroui-editor-design-system"]`, or
 * the `setDesignSystem()` API in `site/lib/theme.ts`.
 */
export const DEFAULT_DESIGN_SYSTEM: string | null = null;
