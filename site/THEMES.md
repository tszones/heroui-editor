# Themes on the documentation site

How this repository's own site loads and tests themes. For using the editor in an app, see
[theming](docs/theming.mdx).

## Export slot

[`design-system.css`](design-system.css) is imported last, so the variables and
`@layer components` overrides of a pasted Design System export win over the site's own
styles. Leave the file empty to keep the HeroUI default theme.

## Activation contract

The active theme lives on the root `<html>` element so every portal — `Popover`,
`Dropdown`, `Modal`, `Toast`, and the editor’s selection toolbar and slash menu — inherits
the same variables:

- Light: `<html data-theme="<name>-light">`
- Dark: `<html class="dark" data-theme="<name>-dark">` — both the `dark` class and the
  data attribute are required.
- Default HeroUI theme: `<html class="light" data-theme="light">` or
  `<html class="dark" data-theme="dark">`.

The site does not limit activation to its bundled presets. Activate any exported theme
name in one of three ways:

1. Set `DEFAULT_DESIGN_SYSTEM` in [`site/lib/design-system-config.ts`](lib/design-system-config.ts).
2. Preview with a query parameter: `/?design-system=glass` or
   `/?design-system=acme-design-system&scheme=dark`. `?theme=glass` also selects a theme
   name when it is not `light` or `dark`.
3. Call `updateTheme({ preset: 'acme-design-system' })` from `site/lib/theme-store.ts`,
   or use the pure activation helpers in `site/lib/theme.ts`.

The inline bootstrap script in `site/index.html` and `site/public/404.html` applies the
stored preset/theme, legacy values such as `glass-light` or plain `light` / `dark`, and
the current query before first paint. If an official `@font-face` or font variable is
part of the export, load the font with the export; the site only ships Inter and Geist
Mono as layered fallbacks in `site/defaults.css`, which exports override.

## Theme presets on this site

The design theme menu keeps the eleven HeroUI docs palettes: Default, Sky, Lavender, Mint,
Netflix, Uber, Spotify, Coinbase, Airbnb, Discord, and Rabbit. Each supports light and
dark appearance. Their captured tokens are scoped with low-specificity
`:where(html[data-theme="<name>-light"])` selectors so an exported stylesheet still wins.

Previously saved legacy selections now use the real official Pro themes instead of the
site’s former approximations:

| Preset      | Source                                                           |
| ----------- | ---------------------------------------------------------------- |
| `default`   | The HeroUI v3 default tokens                                     |
| `glass`     | Official `@heroui-pro/react/themes/glass`, loaded on demand      |
| `brutalism` | Official `@heroui-pro/react/themes/brutalism`, loaded on demand  |
| `mouve`     | Official `@heroui-pro/react/themes/mouve`, loaded on demand      |

The site loads those Pro stylesheets on demand in `site/lib/pro-themes.ts` instead of
importing all three globally, because unscoped theme rules (for example Brutalism’s
global heading transform) would leak into the default theme. The published editor core
keeps no Pro runtime dependency, and `@heroui-pro/react` is optional rather than part of
the default install. Install it separately with a HeroUI Pro license to enable Pro
components and themes; when it is absent, the build resolves the optional Pro imports to
empty placeholders and the site keeps the open-source HeroUI default theme.

Choose a palette from the desktop header or mobile navigation drawer. The separate
appearance button cycles **System → Dark → Light**. Vibrant palette applies the official
soft semantic foreground rules for accent, success, warning, and danger colors. Preset,
mode, and switch state persist in `localStorage` under `heroui-editor-theme`.

`System` follows `prefers-color-scheme` and updates live when the operating system
changes. The document canvas follows `--background` and `--foreground`. Menus, slash
menu panels, selection toolbars, tables, images, code blocks, and portaled dialogs keep
their own official tokens, including glass blur and background gradient surfaces.

## How HeroUI resolves the theme

HeroUI reads the resolved color-mode class and a data attribute. The site always sets the
resolved `light` or `dark` class and uses the official `<name>-light` / `<name>-dark`
attribute for named themes:

```html
<!-- Default theme, dark appearance -->
<html class="dark" data-theme="dark">

<!-- Glass Pro theme, light appearance -->
<html class="light glass-light" data-theme="glass-light">

<!-- Any exported Pro theme, dark appearance -->
<html class="dark acme-design-system-dark" data-theme="acme-design-system-dark">
```

The `data-theme-preset`, `data-theme-mode`, and `data-theme-resolved` attributes mirror
the same state for the switcher and tests; they do not replace the official activation
contract. Because the resolved `light` or `dark` class is always present, HeroUI
components, Shiki code tokens, and Mermaid diagrams follow the active theme without a
second stylesheet.

## Theme editor

Open `/themes` (or `/zh-CN/themes`), also linked from the theme menu’s **Edit theme**. The page is one stage in the current theme with three scenes of real editor content: a document, a review, and components. Every theme is a strip under the stage, and one row below it holds accent, base, font, radius, undo, random, and reset. **Copy CSS** copies the whole theme: all 44 variables for light and dark, plus your custom CSS. The code button opens a side panel with that CSS, every variable, and CSS import. Custom overrides are kept in `localStorage` (`heroui-editor-custom-theme`), reset back to the official theme, and travel with the preset and mode in a `?custom=` share link. Opening a share link previews the theme on `/themes`; your own saved theme is replaced only when you change or save it. Styles in a shared theme that load files from other sites are left out. Choosing an official preset clears custom overrides so the preset stylesheet applies cleanly.

## Verify the integration

After adding an export, run the package checks:

```bash
bun run typecheck
bun run test
bun run build
bun run verify:design-system
```

The unit tests check the official import order, selector contracts, and activation with
arbitrary names. The verification script loads the built site in Chrome with the default
export fixture as well as the official Glass, Brutalism, and Mouve themes, and asserts
computed colors, radius, field-radius, spacing, fonts, shadows, glass blur, editor
controls, mobile routes, and the static 404 page. Screenshots and the report are written
to `artifacts/design-system-compat/`.

## What not to do

Do not wrap the editor in a second design system or hard-code colors, radii, shadows, or
font stacks in component CSS. If a control is missing or wrong, the fix belongs in the
editor’s own components or in the export slot — otherwise the seam this project exists to
remove comes straight back.
