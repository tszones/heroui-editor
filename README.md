# heroui-editor

A React block editor for [HeroUI](https://heroui.com). Install the core package
with `bun add heroui-editor`, or copy the editor layout and toolbar into your app
and edit those files in your repo. The core handles document formats, selection,
history and keyboard shortcuts. Source and issues live at
[tszones/heroui-editor](https://github.com/tszones/heroui-editor).

The MIT-licensed core is published on npm with its source included. The site also
ships MIT source for the basic editor, toolbar and free blocks through a shadcn
registry.

## Features

- Headings H1–H3, paragraphs, bulleted, numbered, and check lists, quotes, dividers
- Code blocks with Prism syntax highlighting, a language menu and a copy button in the
  block header; plain text blocks stay unhighlighted
- Mermaid code blocks render the diagram under the editable source, with parse errors
  reported inline and the library loaded on demand
- Tables with editable cells, header rows, row and column actions, and Tab navigation
- Image blocks with alt text, URL insertion and an optional application upload handler
- Bold, italic, underline, strikethrough, inline code, highlight, subscript and superscript
- Font family, size, text color and highlight color with theme defaults
- Pull quote blocks, a document outline, and auto-linking of typed web addresses
- Two or three columns, cards and collapsible sections with shared history
- An Insert menu for dates, emoji, equations, ruby readings, polls and star reviews
- Optional YouTube, Figma and X previews loaded only on request
- Host-supplied mentions and completions, topic and placeholder highlights, and optional dictation
- Clear inline formatting and link selected words by pasting a web address
- Block alignment and indentation, driven by Lexical element properties
- Block gutter for inserting below and reordering blocks (drag or Arrow Up/Down)
- Markdown shortcuts and paste at the cursor, plus Markdown and HTML import/export
- Word and character counts, optional overflow highlighting and a block context menu
- Find and replace across inline formats, tables and code, as one undo step
- Undo and redo, read-only mode, seeded documents
- HeroUI formatting toolbar, slash insert menu, and floating selection toolbar
- Light and dark themes driven by HeroUI tokens

For the full comparison with shadcn-editor's 60 examples, see [PARITY.md](PARITY.md).
Shared editing, comments, AI and chat remain outside this build.

## Installation

Use React 19, Tailwind CSS v4 and HeroUI v3 (`@heroui/react` and `@heroui/styles`).
Install the package in your app:

```bash
bun add heroui-editor
```

The package contains compiled ESM, TypeScript declarations, its MIT-licensed `src/`
source and a Tailwind entry. For local development, run `bun install` and `bun run dev`
from this directory to start the docs site.

Load these imports in order. The last one scans the compiled editor classes.

```css
@import "tailwindcss";
@import "@heroui/styles";
@import "heroui-editor/styles.css";
```

```tsx
import { Editor } from 'heroui-editor';

export function Document() {
  return <Editor ariaLabel="Document" className="h-56" />;
}
```

See the [installation guide](site/docs/installation.mdx) for TypeScript settings.

### Edit the toolbar in your project

Open [the local source registry](http://localhost:5273/docs/source-registry) with the
site running. Its install command uses the shadcn CLI and your `components.json`
components alias. You can also copy the two files manually and add `lucide-react`.

- [basic-editor.tsx](site/registry/basic-editor.tsx) owns the layout and defaults.
- [format-toolbar.tsx](site/registry/format-toolbar.tsx) owns the buttons. Remove an
  entry from `formats` and its unused icon import, or rearrange the entries.
- For an existing `Editor` pass `toolbar={<FormatToolbar />}`. The built-in toolbar
  stays available with `toolbar={true}` and `toolbar={false}` hides it.

Core upgrades leave copied files alone. Preview source updates with `--diff` before
merging them. See [the source guide](site/docs/source-registry.mdx) for examples.

## Writing tools

```tsx
<Editor
  mentions={[{ id: 'editor-1', name: 'Mina' }]}
  completions={['release notes', 'release checklist']}
  maxLength={280}
  textPatterns
  contextMenu
  embeds
/>
```

Try `@Mi`, `:wave`, `rel` or `/equation`. The limit highlights excess text without
truncating it. Media previews need a separate click. Set `dictation` to offer browser
speech recognition with a start button and transcript review. Supply `locale` for text
direction and `messages` for translated labels.

Use `extendedNodes={false}` if your storage schema cannot accept the additional document
nodes. See the [Editor props](site/docs/editor.mdx) before enabling them for existing data.

## Tables and images

Type `/table` on a new line or use the toolbar to choose a table size. Inside a cell,
**Table actions** changes the grid and header rows. Type `/image` to insert a URL and
alt text. Applications can supply `uploadImage(file, signal)` to enable file selection,
paste and drop for a single image. Return a durable URL and respect the abort signal.
The landing editor and image example read small local files as data URLs for the demo.

Use Lexical JSON to save a document. HTML supports tables and images, and Markdown
handles pipe tables with a header row and standalone images. The blocks guide has
[table and image demos](site/docs/blocks.mdx).

## Run the site

```bash
bun install
bun run dev        # site on http://localhost:5273
bun run typecheck
bun run test
bun run build
bun run test:install  # separate temporary React app, requires network access
```

The install check builds the release package, installs it outside this repository,
uses the shadcn CLI against a loopback registry, edits the toolbar, checks the diff
and runs strict TypeScript and a production build. The regular tests stay offline.

### Package release checks

Keep the workspace manifest private. Its direct exports are for workspace consumers.
Use `pack:core` to build a private archive for local installs and the pinned Pro
bundle. Use `publish:core` to stage the public package and publish it to npm after
authenticating with npm; add `--dry-run` to print the tarball name, size and SHA-256
without publishing. Both build only `src/` in a fresh directory, resolve workspace
versions, and include the compiled ESM, declarations, MIT source and Tailwind entry.
The `version` field in `package.json` is the release version.

Before a release, check both the built site’s `dist/r/registry.json` and the installed
app. Verify typing, formatting, undo, read-only mode and custom buttons in the browser.
Confirm the release version and package name before publishing.

## Documentation

The site includes a live editor, feature examples at `/examples`, complete layouts at
`/blocks`, pricing at `/pricing` and the documentation. The docs
adapt the [official HeroUI v3 docs source](https://github.com/heroui-inc/heroui/tree/v3/apps/docs/src):
its fluid sidebar/article/contents grid, typography, theme tokens, rounded controls,
demo frames, and code panels. Text uses Inter and code uses Geist Mono. The sidebar
appears from tablet width; below the desktop contents breakpoint, a sticky page-contents
bar replaces the right column. Mobile navigation uses an accessible HeroUI drawer.
Source revision, modifications, and Apache-2.0 attribution are recorded in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), with licenses retained in the built site.
The documentation starts at
`/docs/introduction` in the local site. Its reading order is:

| Section | Pages |
| --- | --- |
| Getting started | Introduction, installation, quick start, source registry, AI tools |
| Guides | Blocks and formatting, content and state, Markdown, theming, extensions |
| Components | Editor, toolbar, slash menu, floating toolbar, status bar |
| Reference | Commands and helpers, keyboard shortcuts |
| Project | Roadmap |

[The page catalog](site/lib/doc-catalog.ts) owns metadata and reading order.
[Page components](site/lib/doc-pages.ts) pair those entries with MDX and icons.
[The route helper](site/lib/docs.ts)
provides route lookup and page neighbours. Search ranks page titles, descriptions,
section headings, feature names and MDX text. The [search plugin](site/lib/search-plugin.ts)
reads the catalog’s MDX files at build time and provides searchable sections through a
virtual module, keeping raw MDX imports out of the browser’s search initialization.
Documentation edits refresh that index during development. Enter opens the first result
at the matching section when available. Escape dismisses the dialog.
The table of contents follows rendered headings. The title row provides page copying
and adjacent-page navigation.

To add a page, add its metadata to the catalog, create its MDX file in `site/docs/` and register it in
`site/lib/doc-pages.ts`. Use second-level headings for major topics and third-level headings
for subsections. Functional guides and component pages include runnable examples using
`<Preview example="slash-menu" />`; `Callout` is available for contextual notes. Keep quick
start focused on the first integration; put prop details in the component reference and
persistence or conversion examples in the relevant guide.

Each example is a standalone default-exported React component in `site/examples/`. Import
only public package APIs and include its seed or state handling in the same file so the
source can be copied into a consumer app. `Preview` renders that component and reads the
same file through the build-only `?example-source` Vite plugin. Shiki produces light/dark
tokens at build time, rendered as escaped React text with line numbers; the browser does
not load the highlighter. View code opens that source in a dialog and leaves the
live editor mounted. Reset explicitly remounts just that example. The `/examples`
page lists the same demos. An example can export `previewOptions`,
a small object of boolean defaults. Its properties panel changes those props live, and
the copied source includes only values that differ from the defaults. The JSON snapshot example uses memory only,
and the Markdown example imports and exports the live document. The blocks guide renders
the block gallery, and content and state uses `DocumentExample` for live JSON, Markdown,
and HTML output. There are no separate components or playground routes.

### Source registry

[The registry catalog](site/lib/registry-catalog.ts) selects the free source files.
The site renders the same TSX that the build embeds in `/r/<name>.json`. The two
registry-only files are separate from the single-file gallery. In particular,
`example basic-editor` shows `<Editor />`, while `registry basic-editor` includes
both editable files. The registry accepts explicit paths and appends the MIT notice.

### Blocks and pricing

Use [the block catalog](site/lib/block-catalog.ts) for both the gallery and pricing.
Free compositions live in `site/examples/` and include their copyable React source.
The build embeds the source of registered examples, free blocks and explicitly listed
docs-only variants. Register new public examples before using them. Unlisted TSX files
in that directory fail the build.

Pro previews in `site/components/blocks/` are deliberately small public demos. Everything
in this package, including those demos, can be exported with the repository. Keep private
source packs and release archives outside this tree and the site's import graph.
Both development and production builds show the one-time price. No purchases, license checks or
Pro downloads are available. The editor API and stored documents have no plan dependency.

### AI tools

Open [the guide](site/docs/ai-tools.mdx) at `/docs/ai-tools`. From this directory,
`bun scripts/agent.ts list --json` lists offline guides, free examples, registry items and prompts.
Use `bun scripts/agent.ts registry basic-editor` to inspect the installable JSON.
Review [the skill](skills/heroui-editor/SKILL.md) before installing it.

Vite generates `/llms.txt`, `/llms-full.txt`, Markdown pages, a sitemap and skill discovery
from the same catalogs. The page copy action reads static Markdown. Add a plain Markdown
representation for each new MDX component in [agent-content.ts](site/lib/agent-content.ts).
Only registered public examples can appear in the CLI and generated documents.
Each browser route advertises its Markdown counterpart and site index through HTTP Link
headers. Keep [the static routes](site/lib/markdown-routes.ts) in sync with [the router](site/app.tsx)
so direct navigation works and missing documents return HTTP 404.

### Brand assets

The shared brand mark and browser icons live in `site/public/`: `icon.png` (256px),
`icon-192.png`, `apple-touch-icon.png` (full-bleed square), and `favicon.ico`
(16–128px). All four are the same artwork scaled down, so replace the set together.
`og-image.png` is the 1200×630 social card built from the same mark.

The mark is original artwork for this project: three rounded text bars and a block
cursor on a `#1a1b1f` rounded tile. It does not reuse a third-party icon pack.

The package API lives in [`src/index.ts`](src/index.ts); the site’s component and helper
reference pages describe it. Check claims against source and keep planned work on the
roadmap.

## Design constraints

- **Open-source dependencies only.** `@heroui/react` and `@heroui/styles` are Apache-2.0.
  Nothing here may depend on a license-gated package.
- **No second design system.** If a control is missing, it gets built here with HeroUI
  primitives, not swapped for another library's version.
- **Extensions over plugins.** Blocks, input rules, and commands are Lexical extensions
  declared in one place (`herouiEditorExtension`).
- **Claims match the build.** Planned work is labelled as planned, in the docs and here.

## Layout

```
src/            the package
  editor.tsx    root extension, composer, placeholder
  toolbar.tsx   HeroUI toolbar and block dropdown
  theme.ts      EditorThemeClasses built from HeroUI tokens
  blocks.ts     block types and labels
  block-commands.ts  block transforms, format toggles and clearing
  link-paste.ts      paste a URL at the caret or onto selected words
  markdown-paste.ts  insert Markdown at the caret or replace selected text
  block-format.ts    alignment and indent commands
  block-gutter.tsx   hover gutter for insert below and reorder
  block-insert.ts    block factories and insert-after helper
  block-move.ts      drag and keyboard reordering
  code-block.ts      code language attribute and language list
  code-highlight.ts  Prism highlighting and the unmanaged code header
  code-controls.tsx  language label and copy button for each code block
  find-text.ts       offset search across inline leaves, and replacement
  find-highlights.ts CSS Custom Highlight ranges for matches
  find-replace.tsx   the find and replace bar
  find-command.ts    keyboard shortcuts and the open/close session
  table.ts           table insertion and cell actions
  image-node.tsx     image block, JSON and HTML conversion
  markdown-blocks.ts pipe tables and standalone images
  document-io.ts     Markdown and HTML import/export
  document-stats.ts  word and character counts
  use-selection-state.ts  selection → React state
  cn.ts         class helper
site/           landing and docs (MDX), including interactive component examples
```

## License

Original editor code is [MIT-licensed](LICENSE). The documentation presentation
contains HeroUI adaptations under Apache-2.0; the original MIT license does not
replace those third-party terms. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
for the upstream revision, adapted files, modification notes, and complete licenses.
The built site includes these notices, the MIT/Apache license texts, the Inter and
Geist Mono font licenses, and Vite’s generated `dependencies.md` under `/licenses/`,
linked from the landing-page and documentation footers. Build minification retains copyright and modification comments in JS/CSS.

The MIT core is published on npm with its source included. Opening a public Git
repository remains a separate decision. The project is not affiliated with or
endorsed by HeroUI Inc.
