# heroui-editor

A rich text editor made of HeroUI components, so it already looks like the rest of your app.

[Try it in the browser](https://heroui-editor.tszones.com/playground?preset=full) · [Docs](https://heroui-editor.tszones.com/docs) · [Component styles](https://heroui-editor.tszones.com/components) · [简体中文](https://heroui-editor.tszones.com/zh-CN)

[![Watch the 30-second demo: an empty project becomes a working editor](https://demo.tszones.com/poster.jpg)](https://demo.tszones.com/demo-30s.mp4)

<img src="https://github.com/tszones/heroui-editor/releases/download/showcase/theme.webp" alt="Switching themes: the toolbar, checklist and table of the editor change color with the page" width="100%">

`heroui-editor` is MIT-licensed and free on npm. HeroUI Editor Pro is a separate,
optional one-time $29 per developer page editor; it is not HeroUI Pro, and the editor
API and default install do not require it.

## Install

```bash
bun add heroui-editor @heroui/react @heroui/styles
```

<details>
<summary>npm, pnpm or yarn</summary>

```bash
npm install heroui-editor @heroui/react @heroui/styles
pnpm add "heroui-editor@$(npm view heroui-editor version)" @heroui/react @heroui/styles
yarn add heroui-editor @heroui/react @heroui/styles
```

With pnpm 11 and later, keep the version in the command. Without it, pnpm skips versions
published in the last 24 hours and can install `0.0.0-stage`, an empty placeholder.

</details>

Put these imports, in this order, in the stylesheet that Tailwind processes:

```css
@import "tailwindcss";
@import "@heroui/styles";
@import "heroui-editor/styles.css";
```

Render the editor:

```tsx
import { Editor } from 'heroui-editor';

export default function Page() {
  return <Editor aria-label="Note" className="h-56" />;
}
```

It needs React 19, HeroUI v3 and Tailwind CSS v4. The
[installation guide](https://heroui-editor.tszones.com/docs/installation) has the exact
files for Next.js, Vite, React Router, TanStack Start and Astro, and
[explains common setup errors](https://heroui-editor.tszones.com/docs/installation#fix-setup).
If the editor does not show or looks wrong, `npx heroui-editor@latest doctor` names the cause, file and line.
To try the editor without installing anything, [open the Vite example in StackBlitz](https://stackblitz.com/github/tszones/heroui-editor/tree/main/examples/vite?file=src/app.tsx).

## What it does

<table>
<tr>
<td width="50%" valign="top"><img src="https://github.com/tszones/heroui-editor/releases/download/showcase/heading.webp" alt="Selecting a line and turning it into a heading" width="100%"><br><b>Format what you select.</b> Headings, lists, colors and links, from a toolbar beside the words.</td>
<td width="50%" valign="top"><img src="https://heroui-editor.tszones.com/readme/slash.webp" alt="Typing a slash to add a heading, then dragging it above the list" width="100%"><br><b>Type / for any block, drag to move it.</b> Tables, images, code, equations and diagrams.</td>
</tr>
<tr>
<td valign="top"><img src="https://github.com/tszones/heroui-editor/releases/download/showcase/code.webp" alt="Changing a code block to the terminal style" width="100%"><br><b>Give one block another look.</b> Tables, code, callouts, quotes and lists come with several styles.</td>
<td valign="top"><img src="https://github.com/tszones/heroui-editor/releases/download/showcase/columns.webp" alt="Dragging a paragraph beside another one to make two columns" width="100%"><br><b>Drag into columns.</b> Drop a block beside another one.</td>
</tr>
<tr>
<td valign="top"><img src="https://github.com/tszones/heroui-editor/releases/download/showcase/blocks.webp" alt="Selecting two blocks and moving them together" width="100%"><br><b>Move several blocks at once.</b> Drag a box around them, or use the keyboard.</td>
<td valign="top"><img src="https://heroui-editor.tszones.com/readme/paste.webp" alt="Pasting a Word document that keeps its heading, list and table" width="100%"><br><b>Paste from Word.</b> Headings, lists and tables stay; Word's fonts and text colors don't come along. Google Docs and Notion work too.</td>
</tr>
<tr>
<td valign="top"><img src="https://github.com/tszones/heroui-editor/releases/download/showcase/phone.webp" alt="Writing a shopping list on a phone and ticking two items" width="100%"><br><b>Write on a phone.</b> The toolbar scrolls sideways and the text stays above the keyboard.</td>
<td valign="top"><img src="https://heroui-editor.tszones.com/readme/images.webp" alt="Dragging a picture next to two others, then changing their order" width="100%"><br><b>Pictures side by side.</b> Drop one next to another, and drag to change the order.</td>
</tr>
<tr>
<td colspan="2" valign="top"><b>And also</b><ul>
<li>Comments on selected words, and suggested changes to accept or reject</li>
<li>Markdown and HTML, in and out</li>
<li>Find and replace, mentions, word count, read-only mode</li>
<li>A separate reader that shows a saved document without loading the editor</li>
<li>Keyboard shortcuts, and input methods for Chinese, Japanese and Korean</li>
</ul></td>
</tr>
</table>

## Is it for you?

**Yes**, if your app uses HeroUI v3 and you want tables, comments or images without
restyling another editor to match.

**Look elsewhere**, if you need several people typing in one document at the same time, or
your app doesn't use HeroUI or Tailwind CSS. The
[comparison](https://heroui-editor.tszones.com/docs/compare) shows when Tiptap, BlockNote,
Plate or another editor fits better.

## Turn on what you need

The toolbar, slash menu and Markdown shortcuts work from the start. The rest is a prop away:

| Prop | What people get |
| --- | --- |
| `blockHandle` | A handle beside each block: drag, make columns, move several at once |
| `blockStyles` | Several looks for tables, code, callouts, quotes, lists and more |
| `comments` | A comment button on selected words |
| `uploadImage` | Images from the computer, by picking, pasting or dropping |
| `statusBar` | Word and character counts |

Two styles come with the package. The [style gallery](https://heroui-editor.tszones.com/components)
has the others, to copy into your project:

```tsx
import { Editor, gridTable, plainCode } from 'heroui-editor';

const blockStyles = { table: [gridTable], code: [plainCode] };

<Editor aria-label="Note" blockHandle blockStyles={blockStyles} />;
```

## Save and change it

`onChange` receives the document as JSON, and `defaultValue` shows it again:

```tsx
<Editor
  aria-label="Note"
  className="h-56"
  defaultValue={note}
  onChange={(state) => save(JSON.stringify(state))}
/>
```

- [Save and load documents](https://heroui-editor.tszones.com/docs/content-state)
- [Match your theme](https://heroui-editor.tszones.com/docs/theming)
- [Copy a toolbar or menu into your project](https://heroui-editor.tszones.com/docs/source-registry), and edit it like your own code
- [Upload images](https://heroui-editor.tszones.com/docs/uploads)
- [Every prop](https://heroui-editor.tszones.com/docs/editor)

# Reference

Everything below is detail: the full feature list, the extension points and how this
repository is built.

## Full feature list

- Headings H1–H3, paragraphs, bulleted, numbered, and check lists with real HeroUI Checkbox markers, quotes, dividers
- Code blocks with Prism syntax highlighting, a language menu and a copy button in the
  block header; `codeBlockWrap` (default `true`) toggles wrapped lines vs. horizontal scrolling
- Mermaid code blocks render the diagram under the editable source, with parse errors
  reported inline and the library loaded on demand
- Tables with movable column widths, merged cells, header rows and columns, and handles to select, move, duplicate, insert and delete rows and columns (`tableHoverActions`)
- Visual `variants` for tables (`default`, `striped`, `minimal`, `card`), headings (`default`, `editorial`, `compact`), the selection toolbar (`default`, `pill`, `minimal`) and the slash menu (`default`, `compact`, `spacious`). Unknown values fall back to the current appearance
- Image blocks with alt text, URL insertion and an optional application upload handler
- Bold, italic, underline, strikethrough, inline code, highlight, subscript and superscript
- Font family, size, text color and highlight color with theme defaults
- Pull quote blocks, a document outline, and auto-linking of typed web addresses
- Two or three columns, cards and collapsible sections with shared history
- An Insert menu for dates, emoji, equations, ruby readings, polls and star reviews
- Optional YouTube previews loaded by default, and Figma and X previews loaded on request
- Host-supplied mentions and completions, topic and placeholder highlights, and optional dictation
- Clear inline formatting and link selected words by pasting a web address
- Block alignment and indentation, driven by Lexical element properties
- [Blocks of your own](site/docs/your-own-block.mdx) in one file each, with menus, export and the read-only view
- Block handle with a searchable menu to convert, color, duplicate, copy, move, insert and delete
- Drag blocks in and out of columns, quotes, callouts, sections and lists, or beside each other to make columns
- Whole-block selection with Escape and the arrow keys, or a drag from the margin
- Markdown shortcuts and paste at the cursor, plus Markdown and HTML import/export
- Word and character counts, optional overflow highlighting and a block context menu
- Find and replace across inline formats, tables and code, as one undo step
- Anchored comment threads with a selection action, replies, jump-to-thread and a collapsible panel
- Reviewable insert/delete/replace suggestions (text, paragraphs, headings, lists) with Accept/Reject, Accept all / Reject all, Undo and a mock AI demo
- Undo and redo, read-only mode, seeded documents
- HeroUI formatting toolbar, slash insert menu, and floating selection toolbar
- Light, dark, and system modes, eleven HeroUI docs palettes, a persistent Vibrant palette option, and compatibility with saved Glass, Brutalism, and Mouve themes
- In-browser Design System editor at `/themes` (and `/zh-CN/themes`): a full-screen stage with document, review, and component scenes, every theme as a strip, and one row for accent, base, font, radius, undo, random, and reset. Copy CSS exports the whole theme; a side panel lists every variable and imports Web CSS. Custom themes persist locally, reset, and share through `?custom=` links. A share link is a preview on `/themes` until it is edited or saved, styles that load files from other hosts are dropped, and account pages (sign-in, password and email pages, `/account`, `/purchases`, `/cli`, `/admin`) always use the official theme

Real-time collaboration, provider-backed AI calls and chat remain outside this build.

## Setup details

For local development of this repository, run `bun install` and `bun run dev`
from this directory to start the docs site.

The editor core only requires the open source `@heroui/react` and `@heroui/styles` packages.
`@heroui-pro/react` is an optional enhancement and is not installed by default; install it
separately with a HeroUI Pro license only when using Pro components or Pro themes. Without
it, `bun install`, typecheck, build and the site work with OSS dependencies alone: the Vite
config resolves the optional Pro CSS/themes to empty placeholders and the site keeps the
open-source HeroUI default theme. The editor follows any official HeroUI Design System Web
CSS export. Paste the export after the official imports or into
[`site/design-system.css`](site/design-system.css), then activate names on `<html>` with the
resolved `light`/`dark` class and `data-theme="<name>-light|dark"`. See
[theming](site/docs/theming.mdx) and, for this site, [its themes](site/THEMES.md).

The writing canvas follows `--background` and `--foreground`. Toolbar, status bar,
borders, code blocks, tables, and menus keep their own tokens. Choose a card or a
see-through canvas explicitly:

```tsx
<Editor aria-label="Document" className="h-56" />
<Editor canvas="surface" aria-label="Card" className="h-56" />
<Editor canvas="transparent" aria-label="Inline" className="h-56" />
```

`onChange` receives the saved document, and text, emptiness and counts as a second argument:

```tsx
<Editor
  onChange={(state, { text, isEmpty, words, characters }) => {
    console.log(state, text, isEmpty, words, characters);
  }}
/>
```

Each detail is worked out when it is read. `onChange` skips initialization and
selection-only updates; read-only editors still report programmatic content changes.
Non-text blocks count as content for `isEmpty`. To save HTML, call `exportHtmlSource(editor)`
through an instance captured by `onEditorReady`, for example on submit.

See the [installation guide](site/docs/installation.mdx) for TypeScript settings.

### Blocks Pro (no longer sold)

Blocks Pro **0.3.0** is a commercial source pack containing **Document Workspace**
and **Flashcard Studio**. New purchases are closed. Existing buyers keep their
orders, downloads, tokens and license terms (`blocks-pro-commercial-1`), and can
find the same steps on `/purchases`.

Buyers install with `heroui-editor-pro` (published on npm; current CLI release
0.1.0):

```bash
bunx heroui-editor-pro login
bunx heroui-editor-pro status
bunx heroui-editor-pro install
```

`login` starts a device-code flow: open the printed `/cli` link, sign in to the
purchasing account and approve the code within 10 minutes. `install` downloads an
eligible release with a Bearer token, verifies SHA-256 and safely extracts into
`heroui-editor-blocks-pro-<version>`. Run it again for updates; use `--version <version>`
to select a release and `--dir <new-directory>` to keep an existing edited copy.
A non-empty target is refused by default. Follow the installed README to run or
integrate the workflows. `bunx heroui-editor-pro logout` removes the saved login.

Manage and revoke CLI/CI tokens on `/purchases`. For CI, inject
`HEROUI_EDITOR_PRO_TOKEN` from the CI secret store and run
`bunx heroui-editor-pro install`; no browser login is needed. The environment token
overrides the saved login and remains active after local logout until unset or revoked.

### Edit the toolbar in your project

Open [the local source registry](http://localhost:5273/docs/source-registry) with the
site running. Its install command uses the shadcn CLI and your `components.json`
components alias. You can also copy the two files manually and add `lucide-react`.

- [basic-editor.tsx](site/registry/basic-editor.tsx) owns the layout and defaults.
- [format-toolbar.tsx](site/registry/format-toolbar.tsx) owns the buttons. Remove an
  entry from `formats` and its unused icon import, or rearrange the entries.
- For an existing `Editor` pass `toolbar={<FormatToolbar />}`. The built-in toolbar
  stays available with `toolbar={true}`, `toolbar="compact"` uses a shorter built-in
  toolbar, and `toolbar={false}` hides it. `toolbarPosition="bottom"` places the
  built-in or custom toolbar after the document.
- For a few controls, use the exported primitives inside the same `Editor`:

```tsx
import { Editor, EditorButton} from 'heroui-editor';

function CompactToolbar() {
  return (
    <>
      <EditorButton command="bold" />
      <EditorButton command="undo" />
      <EditorButton command="redo" />
    </>
  );
}

export function Note() {
  return <Editor aria-label="Note" toolbar={<CompactToolbar />} />;
}
```

`useEditorSelector((state) => state.selection.bold)` re-renders only when that
value changes. Pass `label` or `messages` for Chinese or English copy. The
buttons disable themselves in read-only mode and throw outside the composer.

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
direction and `messages` for translated labels. Message groups cover the writing
controls, image and table dialogs, find/replace, more formats, outline, code controls,
comment actions, block gutter, selection toolbar and accessible table region, so both
visible copy and aria names can be localized (omitted keys keep English defaults).

Use `extendedNodes={false}` if your storage schema cannot accept the additional document
nodes. See the [Editor props](site/docs/editor.mdx) before enabling them for existing data.

### Menus on characters of your choice

```tsx
import { Editor } from 'heroui-editor';
import { defineTrigger } from 'heroui-editor/extend';

const topics = defineTrigger({
  trigger: '#',
  label: 'Topics',
  items: ({ query }) =>
    ['HeroUI', 'Lexical']
      .filter((title) => title.toLowerCase().includes(query.toLowerCase()))
      .map((title) => ({
        title,
        run: ({ insertText }) => insertText(title + ' '),
      })),
});
const extensions = [topics];

<Editor extensions={extensions} />;
```

`items` can return a Promise and receives an `AbortSignal`; old requests cannot replace newer
queries. The built-in slash menu, mentions and completions remain available. Use
`<TriggerMenus triggers={extensions} />` inside a manual Lexical composition.

`Editor` combines custom triggers, slash commands and built-in suggestions into
one `TriggerMenuController` session. Internal rule adapters own matching and
insertion; the session owns precedence, keyboard/IME handling, dismissal, ARIA
and request cancellation. Slash opens at the start of a line or after a space and reads up to 24 characters.
Mentions, emoji and completions keep node-local matching, token insertion,
wrapping arrow navigation and Tab acceptance; Shift+Enter inserts a line break.
Slash and custom triggers stop at the first/last option and dismiss on Tab.
All menus keep focus in the editor, close on outside scrolling/clicks, blur or
composition start, and suppress a dismissed match until its text or caret changes.

See the [trigger guide](site/docs/slash-menu.mdx#custom-triggers) and
[sync/async example](site/examples/suggestion-menus.tsx).

## Custom composition

`Editor` mounts `ChecklistCheckboxLayer` automatically. When you build your own layout with
`LexicalExtensionComposer`, render it inside the `relative` container around
`ContentEditable` so check lists paint real HeroUI `Checkbox` markers:

```tsx
import { ChecklistCheckboxLayer, herouiEditorExtension } from 'heroui-editor';
import {
  ContentEditable,
  LexicalExtensionComposer,
} from 'heroui-editor/runtime';

export function CustomEditor() {
  return (
    <LexicalExtensionComposer extension={herouiEditorExtension} contentEditable={null}>
      <div className="relative">
        <ContentEditable aria-label="Document" className="min-h-48 p-4 outline-none" />
        <ChecklistCheckboxLayer />
      </div>
    </LexicalExtensionComposer>
  );
}
```

If you omit the layer, check lists keep a visible tokenized CSS fallback marker with the
same click, keyboard, touch and read-only behavior, so legacy compositions never render
an invisible checkbox. Adding the layer marks the list items and hides that fallback, so
both visuals never appear together. See [extensions](/docs/extensions) for the complete
custom-composition example and the bare fallback demo.

## Code blocks

Code blocks wrap long lines by default and can scroll horizontally when you set
`codeBlockWrap={false}`. The language menu, Prism highlighting and copy button work in
both modes.

## Tables and images

Type `/table` on a new line or use the toolbar to choose a table size. Inside a cell,
**Table actions** changes rows, columns, widths, merged cells and headers. Point at the table
for a row and a column handle, dots that insert, and column edges to drag; set
`tableHoverActions={false}` to hide them while keeping the menus. Deleting takes effect at
once and undo restores it. Type `/image` to insert an image. Drag its edge to resize it, type
while it is selected to write a caption, and use its toolbar for alignment, width, alt text
and a link; `imageToolbar` replaces that toolbar. Drop an image beside another to make a row
of up to four. In a read-only editor a click enlarges the picture. Applications can supply
`uploadImage(file, signal)` to accept image files by dialog, paste and drop. Files show at
once and upload behind the picture. Return a durable URL and respect the abort signal.
The landing editor and image example read small local files as data URLs for the demo.

Use Lexical JSON to save a document. HTML supports tables and images, and Markdown
handles pipe tables with a header row and standalone images with a link and a caption
(`exportMarkdown(editor, { images: 'html' })` also keeps their width, alignment and rows); imported tables larger than
the interactive 100-row by 20-column limit are rejected before nodes are built. Links
accept only http(s), mailto, tel, sms and site-relative `/` or `#` destinations: unsafe
schemes are rejected on input, removed from imported content and stripped on export.
Programmatic writes such as `importMarkdown`, `importHtml`, `proposeEdits`
and comment CRUD commit before returning, so reading or exporting in the same tick sees
the updated state. The blocks guide has
[table and image demos](site/docs/blocks.mdx).

## Site localization

The public docs site supports English (default, unprefixed URLs) and Simplified
Chinese (`/zh-CN`). UI copy lives in `site/i18n/messages/{en,zh-CN}`, guides
have matching `site/docs/zh-CN/*.mdx` files, and the language switcher keeps the
current path, query and hash while persisting the choice. Its globe icon opens
the English / 简体中文 menu without showing a language abbreviation. The site
header and mobile site drawer link to Docs, Playground and Pricing, with GitHub
available as an external icon link. Examples, Templates and AI tools remain
available in the footer and documentation navigation. See
[site/i18n/README.md](site/i18n/README.md) for the architecture, key parity
checks and the workflow for adding another locale.

## Run the site

```bash
bun install
bun run dev        # site on http://localhost:5273
bun run typecheck
bun run test
bun run build
bun run test:install  # separate temporary React app, requires network access
```

`typecheck` checks the site and server plus `tsconfig.test.json` (the `tests/` and
`site/` test files). `test` runs both `./tests` and `./site` so moved site-library tests
are still discovered. The install check builds the release package, installs it outside
this repository, uses the shadcn CLI against a loopback registry, edits the toolbar,
checks the diff and runs strict TypeScript and a production build. The regular tests
stay offline.

Release and browser gates stay explicit in the root Harness:

```bash
bun run harness:verify -- --release  # runs heroui-editor test:install (network required)
bun run harness:verify -- --e2e      # runs heroui-editor test:e2e against a running site
```

With the Vite **dev** site running, `BASE_URL=http://127.0.0.1:5273 bun tests/e2e/trigger-menu-flow.mjs`
checks custom menus at desktop and 390px widths, including async races, ARIA,
focus, scrolling and built-in menu coexistence. Run
`BASE_URL=http://127.0.0.1:5273 bun tests/e2e/menu-session-flow.mjs` against the
same dev site for shared slash/built-in/custom lifecycle, IME and cancellation checks. Its fixture uses Vite's local
module server; screenshots and results go to `artifacts/trigger-menus/`.

`test:e2e` expects the local site at the URL documented in the script (`verify-comments-diff.mjs`),
while `test:e2e:account` remains a manual Worker account flow documented below. Playwright is
declared as a package devDependency; set `PLAYWRIGHT_MODULE` only to override it in a custom
environment.

`bun run test:browsers` walks through typing, IME composition, selection, menus, paste,
drag, tables, touch and more with real input in Chrome, Edge, Firefox and WebKit, and writes
a browser × scene table. See [tests/browsers](tests/browsers/README.md).

### Package release checks

Keep the workspace manifest private. Its direct exports are for workspace consumers.
Use `pack:core` to build a private archive for local installs and the pinned Pro
bundle. Use `publish:core` to stage the public package and publish it to npm after
authenticating with npm; add `--dry-run` to print the tarball name, size and SHA-256
without publishing. Both build only `src/` in a fresh directory, resolve workspace
versions, and include the compiled ESM, declarations, MIT source and Tailwind entry.
The `version` field in `package.json` is the release version.

`bun run test:recipes` builds [the project behind the recipe pages](examples/recipes) with the
latest npm release and uses it in a browser; add `--package core.tgz` to try a local archive.
An error in one of its files also names the page that shows it.

The API reference is written from the types. After changing anything public, run `bun run api`
and commit `site/api/model.txt`. A new name also needs a short example in `site/api/examples`,
inside `// #region Name`, a Chinese description in `site/api/text`, and an English one when the
source has no comment for it. `tests/api-reference.test.ts` lists what is missing.

Before a release, check both the built site’s `dist/r/registry.json` and the installed
app. Verify typing, formatting, undo, read-only mode and custom buttons in the browser.
Confirm the release version and package name before publishing.

## AI tools

The public, read-only Streamable HTTP MCP endpoint is
`https://heroui-editor.tszones.com/mcp`; it requires no login or API key. Its
[server card](https://heroui-editor.tszones.com/.well-known/mcp/server-card.json)
comes from the same generated public Markdown, examples and registry as
[llms.txt](https://heroui-editor.tszones.com/llms.txt). Free examples return complete
TSX. Retired Pro previews are not listed.

From this directory, run `bun scripts/agent.ts search "sheet editor"` for local
search or `bun scripts/mcp.ts` for stdio MCP. The commands require a checkout.

Install the existing skill into the current project’s `.agents`, `.claude` and
`.cursor` skills directories:

```bash
curl -fsSL https://heroui-editor.tszones.com/install | sh
```

See [AI tools](site/docs/ai-tools.mdx) for client configuration.

## Documentation

The site includes a live editor and capability Playground at `/playground`,
feature examples at `/examples/:slug`, free templates at `/blocks/:slug`, pricing at `/pricing`,
the Design System editor at `/themes`, and the documentation. The footer links to
`/terms` and `/privacy` (also `/zh-CN/terms` and `/zh-CN/privacy`), with localized
SEO metadata and sitemap entries. [Legal messages](site/i18n/messages/en/legal.ts)
cover the current one-time developer-seat license, 12 months of updates, immediate
`/purchases` and CLI access, and 14-day refunds. The free core remains MIT.
Privacy disclosures follow the account, order, token, feedback and Umami flows,
including optional hosted image uploads and server-side email-template exports.
Purchase, refund, invoice and data requests go to [support@tszones.com](mailto:support@tszones.com).
Page and footer tests are in `tests/legal-pages.test.tsx`; the anonymous system-Chrome
matrix and screenshots are in `artifacts/legal-pages/` (run `bun tests/e2e/legal-pages.mjs`
after building and serving the site). This change requires merge and deployment
before these legal routes are available on the public site. Templates and Examples
share the documentation shell. At the top of the sidebar, a compact section menu
switches between Documentation and an independent Examples sidebar grouped by
category; the Browse group keeps Playground, Pricing and AI tools. The docs
adapt the [official HeroUI v3 docs source](https://github.com/heroui-inc/heroui/tree/v3/apps/docs/src):
its fluid sidebar/article/contents grid, typography, theme tokens, rounded controls,
demo frames, and code panels. The site header, docs controls, and mobile drawer expose
a persistent theme switcher (see `site/THEMES.md`). Text uses Inter and code uses Geist Mono. The sidebar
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
| Components | Editor, toolbar, slash menu, selection toolbar, status bar, AI suggestions, comments |
| Reference | Commands and helpers, keyboard shortcuts |
| Project | Roadmap |

[The page catalog](site/lib/doc-catalog.ts) owns metadata and reading order.
[Page metadata](site/lib/doc-pages.ts) pairs those entries with icons without importing
MDX. The documentation shell and page title render immediately;
[the body renderer](site/components/docs/content.tsx) loads the
[localized MDX registry](site/lib/doc-content.ts) on first entry into docs. Loading
feedback is the shared HeroUI Spinner with a polite screen-reader label, revealed
after 250ms without layout shift and respecting reduced motion; a failed body load
keeps navigation available with a reload action. The search button stays available
while its dialog, search primitives and full-text index load only when opened.
The site imports the lightweight editor messages provider directly; editor runtime
modules load with the demo or document that needs them, not the locale context.
[The route helper](site/lib/docs.ts)
provides route lookup and page neighbours. Search ranks documentation titles, descriptions,
section headings, feature names and MDX text, plus the current locale’s example titles,
descriptions and categories and template titles and descriptions. Results are labeled
Documentation, Example or Template and open that locale’s route. Matches in titles,
descriptions, keywords, section headings and aliases take priority; body text is a fallback
when none of those fields match. Latin words match from the start of a word (allowing
prefixes such as `table` → `tables`); one- and two-character Latin queries match whole
words to avoid unrelated hits such as `ai` in `plain`. Chinese phrases match within
unspaced text. The [search plugin](site/lib/search-plugin.ts)
reads the catalog’s MDX files at build time and provides searchable sections through a
virtual module, keeping raw MDX imports out of the browser’s search initialization.
Documentation edits refresh that index during development. Enter opens the first result
at the matching section when available. Escape dismisses the dialog.
The table of contents follows rendered headings. The title row's Copy page menu copies
the page as Markdown, opens the raw Markdown, and opens the public page in ChatGPT or
Claude; adjacent-page navigation sits beside it.

To add a page, add its metadata to the catalog, create its MDX file in `site/docs/` and register it in
`site/lib/doc-content.ts`. Use second-level headings for major topics and third-level headings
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
live editor mounted. Reset explicitly remounts just that example. Each example also
renders inside the documentation shell at `/examples/:slug` with the category-grouped
Examples sidebar; `/examples` opens the default editor example. An example can export `previewOptions`,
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

### Templates and pricing

Use [the block catalog](site/lib/block-catalog.ts) for templates. Entries with `access: 'free'` appear in
the documentation sidebar, search, sitemap and agent files. Entries with `access: 'retired'` and the
`/blocks` index stay reachable at their old URLs with a notice that Blocks Pro is no longer sold, are
`noindex`, and appear nowhere else. `/pricing` lists what the free MIT core includes and the
optional one-time $29 Pro page. Template bodies and demos load in a deferred `block-stage` chunk
so the shell and title stay stable.

[`/pro`](site/pages/pro.tsx) is the product page of the paid page editor. It exists only while
[`offerOnSale`](site/lib/offer.ts) names a product: without a sale the address shows the 404 page, and the
header, sitemap and `_redirects` leave it out. The dev server always opens it. The editor on that page is the online
trial from `/try` in a same-origin frame, `?embed=page` for the visitor's own document and `?embed=tour` for the
guided copy, whose steps the page starts through `window.playStep(name)`. Pictures in `site/public/pro/` stand in until
the frame is ready, with reduced motion, and when no trial is uploaded. None of the paid source is in this repository.
Free compositions live in `site/examples/` and include their copyable React source.
The build embeds the source of registered examples, free templates and explicitly listed
docs-only variants. Register new public examples before using them. Unlisted TSX files
in that directory fail the build.

Pro previews in `site/components/blocks/` are deliberately small public demos. Everything
in this package, including those demos, can be exported with the repository. Keep private
source packs and release archives outside this tree and the site's import graph.
The editor API and stored documents have no plan dependency.

### AI tools

Open [the guide](site/docs/ai-tools.mdx) at `/docs/ai-tools`. From this directory,
`bun scripts/agent.ts list --json` lists offline guides, free examples, registry items and prompts.
Use `bun scripts/agent.ts registry basic-editor` to inspect the installable JSON.
Review [the skill](skills/heroui-editor/SKILL.md) before installing it.

Vite generates `/llms.txt`, `/llms-full.txt`, Markdown pages, a sitemap and skill discovery
from the same catalogs. `/llms-full.txt` keeps every included resource and prefixes it with
its canonical URL, locale and type; JSON resources are wrapped in a `json` fence. There is
no separate `/zh-CN/llms-full.txt`. Copy page and View as Markdown read the static Markdown files;
the ChatGPT and Claude links encode the public page URL. Add a plain Markdown
representation for each new MDX component in [agent-content.ts](site/lib/agent-content.ts).
Only registered public examples can appear in the CLI and generated documents.
Each browser route advertises its Markdown counterpart and site index through HTTP Link
headers. One `/*` rule sets the security headers for every static asset: `nosniff`,
Referrer-Policy, HSTS and a Content-Security-Policy that limits framing, `base`, plugins and
the destinations of forms: the site's own origin and the newsletter form on
`lists.tszones.com`. Markdown, text, JSON and XML assets share one extension-wide rule per type
(`/*.md`, `/*.txt`, `/*.json`, `/*.xml`) for `Content-Type`. `/r/*` also sends
`Access-Control-Allow-Origin: *` so browser tools can read the source registry; `/r/*` is in
`run_worker_first` too, where the Worker answers `OPTIONS` with 204 and
`Access-Control-Allow-Methods: GET, HEAD, OPTIONS`. Two matching rules that set the
same header are joined with a comma, so set each header in one rule only. Cloudflare Workers
Static Assets allows at most 100 top-level `_headers` rules, and the generator fails the build
above that ceiling. All guides of a language share one `/docs/:page` rule, so a new guide adds none. Keep [the static routes](site/lib/markdown-routes.ts) in sync with [the router](site/app.tsx)
so direct navigation works and missing documents return HTTP 404.

### Brand assets

The shared brand mark and browser icons live in `site/public/`: `icon.png` (256px),
`icon-192.png` (192px), `apple-touch-icon.png` (180px full-bleed square),
`favicon.ico` (16/32/48/64/128px), and `og-image.png` (1200×630 social card).
All of them use the same panda artwork, so replace the set together.

The mark is derived from the Thiings icon `panda.png` ("Panda", Animals). The source
PNG is cropped to its alpha bounds and centred on a `#1a1b1f` tile with 22/256 content
padding; the browser icons use the same rounded tile with transparent corners, while
`apple-touch-icon.png` is a full-bleed square. Thiings icons are free for personal use;
commercial use requires a Thiings lifetime license, which the project owner holds. The
source library is not redistributed. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

The package API lives in [`src/index.ts`](src/index.ts); the site’s component and helper
reference pages describe it. Check claims against source and keep planned work on the
roadmap.

## Design constraints

- **Open-source runtime dependencies.** `@heroui/react` and `@heroui/styles` are Apache-2.0.
  The editor and default install depend only on open-source packages. HeroUI Pro is an
  optional, license-gated integration that must never be required for install, typecheck,
  build or tests.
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
  block-tree.ts      what counts as a block, and the blocks around it
  block-edit.ts      move, duplicate, delete, convert and color blocks
  block-menu-model.ts  actions of the block menu, without a look
  block-menu.tsx     block menu beside the handle, or from the bottom on phones
  block-gutter.tsx   handle beside the hovered block
  block-drag-gesture.ts  follow a drag and find where the blocks would land
  block-drop.ts      put dragged blocks there, or into new columns
  block-selection.ts whole blocks selected instead of text
  block-insert.ts    block factories and insert-after helper
  block-move.ts      move one block next to another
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

`heroui-editor` is published on npm under the MIT license and is free to use, with or without buying
anything. The optional HeroUI Editor Pro page editor is a separate one-time $29 purchase and is not
HeroUI Pro. The source and issues live at [tszones/heroui-editor](https://github.com/tszones/heroui-editor).
The project is not affiliated with or endorsed by HeroUI Inc.
