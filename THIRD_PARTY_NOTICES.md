# Third-party notices

## HeroUI v3 documentation

The documentation presentation adapts the open-source
[HeroUI v3 documentation source](https://github.com/heroui-inc/heroui/tree/6c75c9c64d93325548f2c2affa98aa404bceba37/apps/docs/src),
revision `6c75c9c64d93325548f2c2affa98aa404bceba37`.

Copyright 2025 NextUI Inc. Licensed under the Apache License, Version 2.0.
The [complete upstream license](site/public/licenses/heroui-APACHE-2.0.txt) is retained
verbatim, including its copyright and attribution. At this revision, the upstream
repository and documentation subtree contain no separate `NOTICE` file. The local
[NOTICE.txt](site/public/licenses/NOTICE.txt) records our attribution and modifications;
it is not presented as an upstream notice.

The Apache-2.0 terms continue to apply to the adapted portions. The project's
[MIT license](LICENSE) covers its original code and does not replace or remove
those third-party terms. Dependency licenses and font licenses remain applicable
to their respective packages.

## Adapted files and modifications

Each file containing adapted presentation carries a copyright, license, and
modification notice. Its `@license` comment is retained in the built assets.
Paths below are relative to this package; upstream paths are relative to `apps/docs/src/`.

| Upstream source | Local adaptations | Modifications |
| --- | --- | --- |
| `app/global.css` | `site/styles.css`, `site/docs.css`, `site/docs-theme.css`, `site/docs-controls.css`, `site/docs-overlays.css`, `site/docs-code.css`, `site/docs-prose.css`, `site/docs-examples.css` | Split the styles for the Vite/MDX site; retain the grid, breakpoints, typography, theme tokens, navigation, overlays, and code treatments. |
| `components/fumadocs/layouts/notebook/{client,index,sidebar}.tsx` | `site/components/docs-shell.tsx`, `site/components/docs/{sidebar,nav-list,mobile-bar}.tsx` | Replace Fumadocs/Next.js navigation with the editor's page registry, Wouter, and HeroUI drawer. |
| `components/fumadocs/layouts/notebook/page/{index,client,toc-items}.tsx` | `site/components/docs/{page-header,pager,toc,toc-bar}.tsx` | Render editor metadata, copy the current page, resolve adjacent pages locally, and build the contents list from rendered MDX headings. |
| `components/docs-shell/{docs-actions,appearance-pill}.tsx` | `site/components/docs/{controls,search,search-field}.tsx`, `site/components/theme-toggle.tsx` | Use the editor's page search and light/dark state with the adapted control styling. |
| `components/{component-preview-container,demo-controls,codeblock-client}.tsx`, `lib/demo-controls.ts`, `mdx-components/fumadocs-custom-codeblock.tsx`, `mdx-components/package-managers.tsx`, `app/global.css` | `site/components/{code-block,command-line,mdx}.tsx`, `site/components/docs/{example-preview,example-code,example-controls,preview,pm-tabs,code-tabs,callout}.tsx`, `site/docs-demo-controls.css`, `site/lib/example-variants.ts` | Render real editor examples and build-time Shiki tokens. Boolean preview options stay in the example and are expanded into copyable variants. View code opens the example source in a dialog and leaves the live editor mounted. Adapt callouts and install tabs. |

The editor implementation in `src/`, its documentation text, and its example
source retain their existing licensing and are outside the upstream material
listed above. Upstream HeroUI logos, promotional artwork,
hosted services, and Pro component source are not included in this adaptation.
The project is not affiliated with or endorsed by HeroUI Inc.; the Apache license
does not grant trademark rights.

## Live docs header palette reference (2026-12-17)

The header palette swatches in `site/public/theme-swatches/` and semantic token overrides
in `site/theme-palettes/` were taken from the public
[HeroUI Native components docs](https://heroui.com/en/docs/native/components), checked
on 2026-12-17, under the documentation source Apache-2.0 license above. They reproduce
the docs design-theme control; brand names identify palette choices and do not imply
affiliation. The theme and language components adapt the live header dimensions while
retaining the editor site’s routing, persistence and accessible primitives.

## Fonts

The site redistributes Inter (`@fontsource-variable/inter`), Geist Mono
(`@fontsource/geist-mono`), Anton (`@fontsource/anton`) and Share Tech Mono
(`@fontsource/share-tech-mono`) as unmodified font files. All four use the SIL Open
Font License 1.1. Their complete copyright and license texts are retained verbatim in
[Inter-OFL-1.1.txt](site/public/licenses/Inter-OFL-1.1.txt),
[GeistMono-OFL-1.1.txt](site/public/licenses/GeistMono-OFL-1.1.txt),
[Anton-OFL-1.1.txt](site/public/licenses/Anton-OFL-1.1.txt) and
[ShareTechMono-OFL-1.1.txt](site/public/licenses/ShareTechMono-OFL-1.1.txt).
These font licenses do not change the license of the editor or its documents.

## Brand icon

The site icon assets (`site/public/icon.png`, `icon-192.png`, `apple-touch-icon.png`,
`favicon.ico`, and the mark in `og-image.png`) are derived from the Thiings icon
`panda.png` ("Panda", Animals). The source PNG was cropped to its alpha bounds, scaled
and centred with 22/256 content padding on a `#1a1b1f` tile; browser icons use the
rounded tile with transparent corners, while `apple-touch-icon.png` is a full-bleed
square. Thiings icons are free for personal use; commercial use requires a Thiings
lifetime license, which the project owner holds. The source library is not
redistributed. The derived site mark is not a HeroUI trademark asset.

## Emoji names

`src/locales/{ar,de,es,fr,ja,ko,pt-br}-emoji.ts` hold names and search words from the
annotations of the [Unicode CLDR](https://cldr.unicode.org), version 49
(`cldr-annotations-full@49.0.0`), shortened to the emoji of the menu and at most eight more
words each. They are used under the [Unicode License V3](site/public/licenses/Unicode-3.0.txt).
The npm package carries this notice and the license in its own `THIRD_PARTY_NOTICES.md`.

## Distributed site

The production build includes these human-readable assets without requiring source access:

- `/licenses/NOTICE.txt`: attribution, source revision, modifications, and license scope.
- `/licenses/heroui-APACHE-2.0.txt`: complete, unmodified upstream license.
- `/licenses/heroui-editor-MIT.txt`: complete license for the original project code.
- `/licenses/Inter-OFL-1.1.txt`, `/licenses/GeistMono-OFL-1.1.txt`,
  `/licenses/Anton-OFL-1.1.txt` and `/licenses/ShareTechMono-OFL-1.1.txt`: complete font licenses.
- `/licenses/Unicode-3.0.txt`: the license of the emoji names, complete.
- `/licenses/dependencies.md`: license texts generated by Vite for bundled dependencies.
  This generated inventory supplements the manual HeroUI documentation attribution;
  it does not replace it.

The landing-page footer and documentation footer link to the notices. Keep these
assets and the copyright/modification comments when redistributing the site or
its adapted source. The Apache-2.0 license does not require publishing the
project's own source code.
