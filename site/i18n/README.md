# HeroUI Editor site localization

The public site under `site` ships in English (`en`,
default, unprefixed URLs) and Simplified Chinese (`zh-CN`, `/zh-CN` prefix).
The architecture keeps additional locales additive.

## Layout

- `config.ts`: locale list, URL prefix helpers, `localStorage` preference key
  (`heroui-editor-locale`), `<html lang>` and OG locale values.
- `messages/{en,zh-CN}/`: typed message catalogs split by concern
  (`common`, `docs`, `home`, `pages`, `catalog-*`, `blockPreviews`, `agent`).
  `messages/{en,zh-CN}/index.ts` assembles the catalog; `en` defines the
  `Messages` type and `zh-CN` is checked against it at compile time.
- `locale-data.ts`: the browser locale registry. English copy is part of the
  entry bundle; `loadLocale()` fetches the Chinese copy and the editor's Chinese
  labels as separate chunks on `/zh-CN`. `main.tsx` waits for that catalog before
  hydrating a Chinese page, the pre-rendered HTML carries the same words, and
  `scripts/prerender.ts` adds `modulepreload` links for the chunks. The language
  switcher also loads the next catalog before navigating.
- `provider.tsx`: `SiteI18nProvider`, `useI18n`, `formatMessage`, and `<html
  lang>` updates. The provider reads the active catalog from the passed data or
  the locale registry. The active locale also drives a nested wouter `<Router
  base="/zh-CN">`, so existing `<Link href="/docs/...">` and MDX internal links
  localize automatically without rewriting each component. `messages/index.ts`
  still assembles both catalogs for build scripts and tests; `tests/preload-locale.ts`
  registers the Chinese catalog for synchronous unit renders.
- `seo.tsx`: `title`, description, Open Graph/Twitter tags, canonical and
  `hreflang` alternates (including `x-default`). React moves the tags into
  `<head>`. `structured-data.ts` builds the JSON-LD.
- `messages/*/search-titles.ts`: titles and descriptions for search results and
  link previews of guides and examples. The headings on the pages stay short.
  A guide without an entry uses its own catalog title and description.
- `editor-messages.ts`: Chinese overrides for the editor package's visible
  `EditorMessages` labels, kept for build scripts and tests. The browser reads
  them from `locale-data.ts` (loaded on demand) and passes them to the
  lightweight `EditorMessagesProvider` from `src/first-messages.tsx`, so the
  English editor labels and the Chinese override stay out of the entry bundle.
- `example-text.zh-cn.ts`: what the examples in `site/examples` say on Chinese
  pages. The build puts these strings into the source, so an example exists once
  and a page shows the code it runs. A changed English string fails the build
  until its entry here follows. `tests/example-text.test.ts` finds new ones.
- `localized-catalog.ts`: joins the canonical catalog IDs with localized
  titles, descriptions, categories and agent prompts.
- `site/docs/*.mdx` (English) and `site/docs/zh-CN/*.mdx` (Chinese): rendered
  guide bodies. `site/lib/doc-content.ts` loads one guide at a time by locale and
  slug; `site/lib/doc-pages.ts` provides navigation metadata without MDX.

## Adding a locale

1. Add the locale tag to `locales` and labels to `localeNames`,
   `localeShortNames`, `localeHtmlLang` and `localeOgLocale` in `config.ts`.
   The URL prefix is derived automatically; English stays unprefixed.
2. Copy `messages/en/` to `messages/<locale>/` and translate every value.
   Keep parameter placeholders such as `{title}` and `{query}` unchanged.
   Import and assemble the new catalog in `messages/index.ts` and add its
   dynamic `import()` branch in `locale-data.ts`; typechecking fails on missing
   or extra keys. Register it in `tests/preload-locale.ts` too.
3. Copy `site/docs/` to `site/docs/<locale>/` and translate the prose and
   headings. Keep code fences, commands, API identifiers and component tags
   unchanged. Every translated `##`/`###` heading must keep the English anchor
   with the explicit `{#english-id}` suffix (for example
   `## 表格 {#tables}`); `rehypeExplicitHeadingIds` uses it for the rendered
   `id`, and `doc-search.ts` reads the same suffix so search anchors stay
   valid in every language.
4. Add the locale's MDX folder to `guides` in `site/lib/doc-content.ts`, and run
   `scripts/capture-share-images.mjs` with titles for the new language.
5. Update `localeHtmlLang` checks in `site/index.html` and
   `site/public/404.html` if the new locale needs early `lang`/404 copy.
6. Run `bun run --filter heroui-editor typecheck`, `test` and `build`. Add UI
   copy to `messages/*/pages.ts` or `home.ts`; never hardcode visible strings
   in components.

## Translation maintenance checks

- `site/lib/i18n-check.ts` recursively compares every message key, array
  length and non-empty value against `en`. It runs as a Vite `buildStart`
  plugin (`i18nCheckPlugin`, so a broken catalog fails the production build)
  and in `tests/i18n.test.ts`.
- `site/lib/i18n-completeness.ts` is the Harness gate
  (`editor-i18n-completeness`, rule `.harness/rules/editor-i18n-completeness.md`).
  For every locale in `config.ts` it checks message files exist, nested keys and
  array lengths match English, `EditorMessages` overrides cover the English
  groups, and every slash-menu block has a localized label plus an English
  search alias. It reads `site/` and `src/` from the editor package root, so the
  same check works in this monorepo and in the public export. A missing key
  fails with the file and key path.
- Slash-menu labels and word hints (`side by side`, `title / body`, `toggle`)
  come from `EditorMessages.slash` / `slashHints`. Search matches the visible
  label and the English alias. Symbol hints such as `#` stay untranslated.
- `CommentsPanel` and `SuggestionsPanel` read `EditorMessagesProvider`, so
  Playground, examples and embedded docs follow the site locale.
- Gallery example buttons, export menus and chrome headings read
  `exampleActions` via `useExampleActions`. Command labels that already exist
  on `EditorMessages` (heading, paragraph, bold, undo, redo) use that catalog.
  `editor-i18n-completeness` rejects a new hardcoded English button, aria name
  or chrome heading in `site/examples`. `Markdown` and `HTML` stay untranslated
  format names. Sample sentences stay English. The docs shell supplies the
  editor accessible name, so a single-editor example does not pass an English
  `aria-label` that would override it.
- Click to edit and Sheet editor keep action labels in the example file.
  They follow `document.documentElement.lang`, including after the language
  switcher updates it. Registry files cannot import the site catalog. Sample
  sentences stay English.
- `Playground` is the product name in navigation, footer, docs and page titles.
  Chinese copy keeps that word instead of translating one surface only.
- `tests/i18n.test.ts` also checks that every English guide has a Chinese
  guide with identical fenced code blocks, matching heading anchor IDs, and
  that the static sitemap, `_redirects`, `_headers` and Markdown resources
  include both locales.
- Keep the language preference in `localStorage` (`heroui-editor-locale`) and
  the language switcher (`components/language-switcher.tsx`) reachable in the
  site header, site menu, docs controls and mobile docs bar.
- To add a new translated page, update both the English and localized catalogs
  (`docMeta`) plus the MDX pair; the build fails if a key or index source is
  missing.
