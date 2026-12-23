# HeroUI Editor Pro

A complete document page for React and HeroUI: cover, icon, title, outline, comments, suggestions, autosave and version history around one block editor. [简体中文](README.zh-CN.md)

You need a purchase to use it. See [LICENSE](LICENSE).

## Install

Your project needs React 19 and Tailwind CSS 4. In its folder, run:

```sh
npx heroui-editor-pro login
npx heroui-editor-pro add
```

`add` puts the packages into `vendor/` and installs them with npm, pnpm, Yarn or Bun, whichever the project uses. HeroUI 3 is added when it is missing. Commit `vendor/`, so teammates and CI install the same files. In CI, set `HEROUI_EDITOR_PRO_TOKEN` instead of running `login`. For a new version, see [Updates](#updates).

With pnpm, keep the version number, because without it pnpm can take an old version: `pnpm dlx heroui-editor-pro@0.2.1 login`, then `pnpm dlx heroui-editor-pro@0.2.1 add`.

The stylesheet that loads Tailwind CSS needs these lines, in this order. In a new project, replace the whole file with them: `app/globals.css` in Next.js, `src/index.css` in Vite. The colours and layout of the starter would override HeroUI's.

```css
@import "tailwindcss";
@import "@heroui/styles";
@import "heroui-editor-page/styles.css";
```

Show a page. In Next.js this can be `app/page.tsx`. If your project has a `src/` folder, `app/` and `lib/` are inside it, here and below:

```tsx
import { DocumentPage } from 'heroui-editor-page';

export default function Notes() {
  return <DocumentPage storageKey="notes/first" user={{ name: 'Maya Lin' }} />;
}
```

Open it and write. The page is saved in this browser until you connect your own storage.

<details>
<summary>Install by hand</summary>

Download the archive from [your purchases](https://heroui-editor.tszones.com/purchases) and copy its `.tgz` file into `vendor/`. Then install it, together with `@heroui/react` and `@heroui/styles` if the project does not have them:

```sh
npm install ./vendor/heroui-editor-page-1.2.0.tgz
```

`pnpm add`, `yarn add` and `bun add` take the same paths. Do not unpack the whole archive inside your app: its source would become part of your type check.

</details>

## The source and an example

```sh
npx heroui-editor-pro install --dir heroui-editor-pro
cd heroui-editor-pro
bun install --frozen-lockfile --ignore-scripts
bun run dev
```

The example has sample documents, five themes and ten languages. Keep this folder outside your app.

## Updates

```sh
npx heroui-editor-pro@latest update
```

With pnpm this is `pnpm dlx heroui-editor-pro@0.2.1 update`. It lists what is new and which files it is going to change, and writes after you agree.

- In your app it installs the new package and removes the old one from `vendor/`.
- In the folder that `install` made it merges the new version into the source. Your changes stay, also in files you renamed or moved. Where you and the new version changed the same lines, it leaves conflict markers like Git does and prints the file and line.

`diff` shows this without writing, and `undo` takes the whole last update back. None of it needs Git. If the source lives inside your own project, name the folder and the version it came from: `update --dir src/editor --from 1.1.0`. Saved documents need no conversion. A page with a database or a ready-made block does not open in versions before 1.1.0, so update every place that shows your pages.

## Options of `DocumentPage`

| Option | What it does |
| --- | --- |
| `storageKey` | One key per document. Include the account when people share a browser. |
| `initialDocument` | Content for a document that was never saved. Start from `createDocument({ title })`. |
| `repository` | Where documents live. The default is this browser. |
| `user`, `people` | Who writes, and who is shown at the top, next to comments and after `@`: `{ name, avatar? }`. |
| `readOnly` | Shows comments and history but changes nothing. |
| `locale` | Ten languages: `en`, `zh`, `zh-TW`, `ja`, `ko`, `es`, `fr`, `de`, `pt-BR` and `ar`. All but English and Simplified Chinese load when a page asks for them. A site in Arabic needs `<html lang="ar" dir="rtl">`. |
| `messages`, `editorMessages` | Your own wording for some of the texts, or another language. |
| `uploadImage` | `(file) => Promise<address>`. Without it, images are scaled down and kept in the document. |
| `shareLink` | `(document) => address`. Adds a Share button. |
| `navigation`, `actions` | Your own controls in the left and right bar. |
| `editor` | Mentions, embeds, custom blocks, menu items and a few more options of `heroui-editor`. `CanvasOptions` lists them all; the page sets the others itself. `readyBlocks` and `exportBlocks` are explained under [Ready-made blocks](#ready-made-blocks-and-your-own). |
| `templates` | What a new page can start from: a list of your own, `{ list, store }`, or `false` for none. See [Page templates](#page-templates). |
| `saveDelay` | Pause in typing before a save. 1200 ms by default. |

## Ready-made blocks, and your own

Buttons, steps, a timeline, questions and answers, pictures, a chart, numbers, pros and cons, people and audio have a group of their own in the `/` menu. The small toolbar of a block changes its look. Word and PDF files show a chart as a picture; Markdown, and files made on a server, hold its numbers as a table.

`editor={{ readyBlocks: false }}` takes them out of the menu, and the browser does not download them. A page that already has one still opens.

A block of your own is made with `defineBlock` of `heroui-editor`. To say how files show it, return ordinary blocks, which `make` builds:

```tsx
// recipe.tsx
import { defineBlock } from 'heroui-editor/extend';
import { ChefHat } from 'lucide-react';

export const recipe = defineBlock({
  type: 'recipe',
  label: 'Recipe',
  icon: ChefHat,
  content: 'blocks',
  data: { serves: 4 },
  View: ({ data, children }) => (
    <div className="rounded-2xl bg-surface-secondary p-5">
      <p className="text-sm text-muted">Serves {data.serves}</p>
      {children}
    </div>
  ),
});
```

```ts
// recipe-file.ts
import { make, type PlainBlock } from 'heroui-editor-page/export';

export const recipeFile: PlainBlock = ({ serves, children = [] }) => [
  make.p(make.bold(`Serves ${serves}`)),
  make.callout('neutral', ...children),
];
```

```tsx
<DocumentPage
  storageKey="menu"
  editor={{ extensions: [recipe], exportBlocks: { recipe: recipeFile } }}
/>
```

`children` is what the writer typed. Without a conversion a file holds that text. On a server, pass the same list as `blocks`: `exportDocument(document.body, { format: 'pdf', blocks: { recipe: recipeFile } })`. The menu's Markdown comes from `toMarkdown` of the block, because it can be imported again.

## Page templates

A blank page offers four templates, and “More templates” opens all twelve with a real preview: meeting notes, requirements, weekly update, project plan, decision record, user interview, retrospective, incident runbook, hiring scorecard, reading notes, trip plan and content calendar. “Save as template” in the page menu keeps a page for the next time. Saved ones can be renamed and deleted, and a deletion can be undone.

A page that has text is never replaced. After a question, the template goes below the text. One undo takes a template back, with its title, icon and cover.

One property changes the list. The first four are the ones on a blank page:

```tsx
// notes.tsx
import { DocumentPage, type PageTemplate, pageTemplates } from 'heroui-editor-page';

const brief: PageTemplate = {
  id: 'brief',
  title: 'Launch brief',
  icon: { kind: 'symbol', name: 'rocket', tone: 'accent' },
  document: () => import('./brief').then((file) => file.brief),
};
const templates = [brief, ...pageTemplates.filter(({ id }) => id !== 'trip')];

export const Notes = () => <DocumentPage storageKey="notes" templates={templates} />;
```

```ts
// brief.ts
import { createDocument } from 'heroui-editor-page';
import { make } from 'heroui-editor-page/export';

export const brief = createDocument({
  title: 'Launch brief',
  icon: { kind: 'symbol', name: 'rocket', tone: 'accent' },
  body: make.body(
    make.p('{{me}}, {{today}}. Launch on {{today+14}}.'),
    make.heading(2, 'What we promise'),
    make.bullets('One sentence', 'A price', 'A date'),
  ),
});
```

`{{today}}`, `{{today+7}}` and `{{me}}` become the date and the name of `user` when somebody uses the template. They also work in the cells of a database. `document` can be the page itself, or a function that gets the language and loads it. Nothing of a template is downloaded before somebody points at it.

- `templates={false}` turns all of it off.
- The ready-made pages are written in English and Chinese. In the other eight languages the names and windows are translated, and the pages start in English.
- Saved templates are kept in this browser. With [`Workspace`](#a-sidebar-for-many-pages) they belong to the library: `browserLibrary` keeps them apart by its prefix, `serverLibrary` and `sqlWorkspace` keep up to 60 for each person on your server.
- A saved template has no comments, suggestions or names of authors in it.

To store them somewhere else, pass three methods with `templates={{ list: templates, store }}`. Leave out `list` for the twelve that are there. A `store` without `saveTemplate` only offers what it has:

```ts
// template-store.ts
import type { SavedTemplate, TemplateStore } from 'heroui-editor-page';

async function ask(method: string, id = '', template?: SavedTemplate) {
  const response = await fetch(`/api/templates/${encodeURIComponent(id)}`, { method, body: JSON.stringify(template) });
  if (!response.ok) throw Error(`Templates answered ${response.status}`);
  return response;
}

export const store: TemplateStore = {
  templates: async () => (await ask('GET')).json(),
  saveTemplate: (template) => ask('PUT', template.id, template),
  removeTemplate: (id) => ask('DELETE', id),
};
```

When one of them fails, the window says so and the page is saved as always. An error with `status: 409` says that there is no more room.

## Databases in a page

Type `/database`, `/board` or `/calendar`. One set of rows shows as a table, as a board with a column for each choice, and as a calendar. Dragging a card changes the row, so the other views change with it, and every step can be undone. Each view keeps its own filter, sort order, column widths and hidden properties.

- Properties are text, numbers, one or several choices, dates, checkboxes, links and people. People come from `people`, or from `editor.mentions` when you pass a list for mentions. Without either, `user` can be chosen.
- Every row opens at the side, with its properties and a page of its own.
- Rows pasted from Excel, Numbers, Google Sheets or a web page become rows with matching properties. The menu of a database reads and writes CSV, also the files Excel saves in older Chinese, Japanese and Korean encodings.
- A database is stored inside the document. There is no extra table or request on your server, and pages without one load nothing for it.
- It works with up to about a thousand rows. Relations, rollups and formulas are not included.

`DocumentReader` of this package shows databases to readers. A page that should not load the editor at all can use the small reader of `heroui-editor` with the blocks of this package:

```tsx
'use client';

import { DocumentReader } from 'heroui-editor/reader';
import type { Body } from 'heroui-editor-page';
import { ReaderLocale, readerBlocks } from 'heroui-editor-page/reader';

export function LightReader({ body }: { body: Body }) {
  return (
    <ReaderLocale locale="en">
      <DocumentReader document={body} components={readerBlocks} />
    </ReaderLocale>
  );
}
```

Send `forReaders(document).body` to such a page. It leaves out rows, columns and choices that no view shows, and comments inside rows. A hidden column that a view sorts or filters by stays with you: readers get the order and the rows that result. Of a filter on “today”, readers get the rows of the days around now. In a link that carries the page itself, they also get those of later days, unless the filter asks about a hidden column: that is answered when the link is made. For a program that does not know databases, such as a feed or a search index, `withTables(body)` turns each one into a plain table of the view it was left in.

## Save on your own server

Three files, here for Next.js. First the page:

```tsx
// app/notes/page.tsx
'use client';

import { DocumentPage, serverDocuments } from 'heroui-editor-page';

// Outside the component. Inside, every render would ask the server for the page again.
const documents = serverDocuments('/api/documents');

export default function Notes() {
  return <DocumentPage storageKey="notes/first" repository={documents} />;
}
```

Then the address it talks to:

```ts
// app/api/documents/route.ts
import { documentRequests } from 'heroui-editor-page/server';
import { store } from '@/lib/documents';

const handle = documentRequests({
  store,
  // Put your login check here. Until then only your own computer may use it.
  allow: () => process.env.NODE_ENV === 'development',
});

export { handle as GET, handle as PATCH, handle as POST };
```

`allow` receives `{ key, action, request }`: which document, `read` or `write`, and the request with its cookies. The key comes from the browser, so check that it belongs to this person. If every `storageKey` starts with the account, for example, and `userFrom` is your own login:

```ts
allow: async ({ key, request }) => {
  const user = await userFrom(request);
  return !!user && key.startsWith(`${user.id}/`);
},
```

Whoever may read here gets the comments and every version too, so never open this address to readers. They have [their own page](#share-a-page-with-readers). Return a `Response` to answer with something other than 403.

Last, the database. This one is Postgres, with `npm install pg` and `npm install -D @types/pg`:

```sql
CREATE TABLE documents (key text PRIMARY KEY, list json NOT NULL);
CREATE TABLE document_versions (
  key text, version text, content json NOT NULL, PRIMARY KEY (key, version)
);
```

```ts
// lib/documents.ts
import type { DocumentStore } from 'heroui-editor-page/server';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export const store: DocumentStore = {
  async list(key) {
    const { rows } = await pool.query('SELECT list FROM documents WHERE key = $1', [key]);
    return rows[0]?.list ?? null;
  },
  async content(key, version) {
    const { rows } = await pool.query(
      'SELECT content FROM document_versions WHERE key = $1 AND version = $2',
      [key, version],
    );
    return rows[0]?.content ?? null;
  },
  async change(key, change) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // Two saves of one document wait for each other.
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [key]);
      const { rows } = await client.query('SELECT list FROM documents WHERE key = $1', [key]);
      const { list, add, remove } = change(rows[0]?.list ?? null);
      for (const { id, doc } of add)
        await client.query('INSERT INTO document_versions VALUES ($1, $2, $3)', [
          key,
          id,
          JSON.stringify(doc),
        ]);
      await client.query('DELETE FROM document_versions WHERE key = $1 AND version = ANY($2)', [
        key,
        remove,
      ]);
      await client.query(
        'INSERT INTO documents VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET list = EXCLUDED.list',
        [key, JSON.stringify(list)],
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};
```

<details>
<summary>The same with SQLite</summary>

Run `npm install better-sqlite3` and `npm install -D @types/better-sqlite3`. The tables are created on the first start.

```ts
// lib/documents.ts
import Database from 'better-sqlite3';
import type { DocumentStore } from 'heroui-editor-page/server';

const db = new Database('documents.db');
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS documents (key TEXT PRIMARY KEY, list TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS document_versions (
    key TEXT, version TEXT, content TEXT NOT NULL, PRIMARY KEY (key, version)
  );
`);
const list = db.prepare('SELECT list FROM documents WHERE key = ?').pluck();
const content = db
  .prepare('SELECT content FROM document_versions WHERE key = ? AND version = ?')
  .pluck();
const saveList = db.prepare('INSERT OR REPLACE INTO documents VALUES (?, ?)');
const saveContent = db.prepare('INSERT INTO document_versions VALUES (?, ?, ?)');
const drop = db.prepare('DELETE FROM document_versions WHERE key = ? AND version = ?');
const parse = (text: unknown) => (text ? JSON.parse(String(text)) : null);

export const store: DocumentStore = {
  list: (key) => parse(list.get(key)),
  content: (key, version) => parse(content.get(key, version)),
  change: (key, change) =>
    db
      .transaction(() => {
        const changes = change(parse(list.get(key)));
        for (const { id, doc } of changes.add) saveContent.run(key, id, JSON.stringify(doc));
        for (const id of changes.remove) drop.run(key, id);
        saveList.run(key, JSON.stringify(changes.list));
      })
      .immediate(),
};
```

Add `documents.db*` to `.gitignore`, or the pages end up in your repository.

</details>

`documentRequests` takes a standard `Request` and returns a `Response`, so it also works outside Next.js. In Hono: `app.on(['GET', 'POST', 'PATCH'], '/api/documents', (c) => handle(c.req.raw))`.

- When a page does not open or save, the browser console says why, for example that the server answered 403 or 500.
- Images are kept inside the document unless you pass `uploadImage`. Many hosts refuse requests above a few megabytes, so send images to your own file storage. `/api/images` below is an address of yours that stores the file and answers `{ url }`:

```tsx
uploadImage={async (file) => {
  const response = await fetch('/api/images', { method: 'POST', body: file });
  if (!response.ok) throw Error(`The image was not stored: ${response.status}`);
  return (await response.json()).url;
}}
```

- For another protocol, write the methods of `DocumentRepository` yourself. `applyWrite` from `heroui-editor-page/server` works out what one save stores.

### Who is writing

The page above runs in the browser and does not know who signed in, so it shows no name. Split it in two. The first file runs on your server, reads your login and hands the name on. `currentUser` stands for your own login, for example a function that reads the session cookie with `cookies()` from `next/headers`.

```tsx
// app/my-notes/page.tsx
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { currentUser } from '@/lib/login';
import { Notes } from './notes';

export const metadata = { title: 'Notes' };

async function SignedIn() {
  const user = await currentUser();
  if (!user) redirect('/login');
  return <Notes user={{ id: user.id, name: user.name }} />;
}

export default function Page() {
  return (
    <Suspense>
      <SignedIn />
    </Suspense>
  );
}
```

```tsx
// app/my-notes/notes.tsx
'use client';

import { DocumentPage, serverDocuments } from 'heroui-editor-page';

const documents = serverDocuments('/api/documents');

export function Notes({ user }: { user: { id: string; name: string } }) {
  return (
    <DocumentPage
      storageKey={`${user.id}/first`}
      repository={documents}
      user={{ name: user.name }}
    />
  );
}
```

The name stands under the title and next to comments. Keep the check in `allow` as well: the redirect only decides which page a visitor sees, `allow` decides who gets the text. Nobody is sent to your login page unless you do it here. Whoever `allow` turns away reads "You do not have access to this page."

## Share a page with readers

`shareLink` is an option of `DocumentPage`, next to `storageKey`, and adds a Share button. When pages are on your own server, give readers a short link that follows the page:

```tsx
shareLink={() => `${location.origin}/read/winter-menu`}
```

```tsx
// app/read/[id]/page.tsx
import { DocumentReader } from 'heroui-editor-page';
import { loadForReaders } from 'heroui-editor-page/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { store } from '@/lib/documents';

// Only the pages listed here can be opened by others.
const shared = new Map([['winter-menu', 'notes/first']]);

type Address = { params: Promise<{ id: string }> };

async function read({ params }: Address) {
  const key = shared.get((await params).id);
  return key ? loadForReaders(store, key) : null;
}

export async function generateMetadata(address: Address) {
  return { title: (await read(address))?.title };
}

async function Shared(address: Address) {
  const page = await read(address);
  return page ? <DocumentReader document={page} /> : notFound();
}

export default function Read(props: Address) {
  return (
    <Suspense>
      <Shared {...props} />
    </Suspense>
  );
}
```

To share many pages, keep the ids in your database instead of `shared`. Make each one long and random, so that nobody can guess it, and delete it to take the link back. For an id that is not there, readers see your Not Found page. Next.js answers with status 200 then, because the page has already begun to load, and tells search engines to skip it.

`loadForReaders` returns what readers may have: no comments, suggestions, versions or names of authors. Do not send them what `/api/documents` or `serverDocuments().load()` returns, because all of that is in it, even where `DocumentReader` does not show it. Outside Next.js, answer an address of your server with `loadForReaders(store, key)`. For a document from anywhere else, send `forReaders(document)`.

Without a server, `packDocument` puts the whole page into the link, also without comments and suggestions. Readers need no account and nothing is stored:

```tsx
shareLink={async (page) => `${location.origin}/shared#${await packDocument(page)}`}
```

```tsx
// app/shared/page.tsx
'use client';

import { DocumentReader, type PageDocument, unpackDocument } from 'heroui-editor-page';
import { useEffect, useState } from 'react';

export default function Shared() {
  const [page, setPage] = useState<PageDocument | null>();
  useEffect(() => {
    unpackDocument(location.hash.slice(1)).then(setPage);
  }, []);
  if (page === null) return <p>This link is incomplete.</p>;
  return page ? <DocumentReader document={page} /> : null;
}
```

Such a link holds what the page said when it was made. A long page of text takes about 3,000 characters. An image kept in the document adds 10,000 to over 100,000, and many chat and mail programs cut that off. The Share panel says so above 8,000 characters. `uploadImage` keeps the images out of the link.

## Several pages

`PagesMenu` lists, adds, copies and deletes the pages kept in this browser:

```tsx
// app/pages/page.tsx
'use client';

import { browserDocuments, DocumentPage, PagesMenu } from 'heroui-editor-page';
import { useState } from 'react';

const documents = browserDocuments();

export default function Pages() {
  const [current, setCurrent] = useState('notes/first');
  return (
    <DocumentPage
      storageKey={current}
      repository={documents}
      navigation={
        <PagesMenu documents={documents} prefix="notes/" current={current} onOpen={setCurrent} />
      }
    />
  );
}
```

A page can hold other pages. The menu shows them as a tree, and deleting a page deletes the pages inside it.

### Import from Notion

In Notion, choose Export and then HTML with subpages, or Markdown & CSV. With `importPages`, the menu takes the `.zip` as it is:

```tsx
<PagesMenu
  documents={documents}
  prefix="notes/"
  current={current}
  onOpen={setCurrent}
  importPages={{ address: (key) => `/pages?page=${encodeURIComponent(key)}`, uploadImage, uploadFile }}
/>
```

- `address` returns the address of a page in your app. Links between the pages use it.
- `uploadImage` and `uploadFile` store a file and return its address: `(file) => Promise<address>`. Without them, pictures are scaled down and kept in the pages, and so are attachments up to 4 MB. Larger attachments are named in the list.

The archive is unpacked in the browser and is not sent anywhere. All pages arrive inside one new page, which lists what could not be brought over, so an import can be deleted as a whole and repeated. Stopping keeps the pages that are done. Comments, permissions and automations are not part of an export.

With your own server, pass an object that also has `list` and `remove`, with `serverDocuments` and `type LibraryEntry` from `heroui-editor-page`:

```ts
const documents = {
  ...serverDocuments('/api/documents'),
  list: async (prefix = ''): Promise<LibraryEntry[]> =>
    (await fetch(`/api/pages?prefix=${encodeURIComponent(prefix)}`)).json(),
  remove: async (key: string) => {
    await fetch(`/api/pages?key=${encodeURIComponent(key)}`, { method: 'DELETE' });
  },
};
```

`/api/pages` is an address you write. Check the login there as in `allow`. `list` answers with every page whose key starts with `prefix`, the last changed one first. With the Postgres tables above:

```sql
SELECT d.key, v.content->>'title' AS title, v.content->'icon' AS icon,
  v.content->>'parent' AS parent, v.content->'place' AS place,
  (SELECT (one->>'at')::float8 FROM json_array_elements(d.list->'versions') one
   WHERE one->>'id' = d.list->>'head') AS at
FROM documents d
JOIN document_versions v ON v.key = d.key AND v.version = d.list->>'head'
WHERE starts_with(d.key, $1)
ORDER BY at DESC;
```

`remove` deletes the rows with that `key` from `documents` and `document_versions`.

## A sidebar for many pages

`Workspace` adds a sidebar next to the page: a tree of pages, favorites, recent pages, search and trash. Drag a page to sort it or to put it into another one. Every step can be undone. Type `/page` in the text to make a page inside this one.

One file is enough. This keeps everything in the browser:

```tsx
// app/space/page.tsx
'use client';

import { browserDocuments, browserLibrary, DocumentPage, Workspace } from 'heroui-editor-page';
import { useState } from 'react';

const library = browserLibrary();
const documents = browserDocuments();

export default function Notes() {
  const [page, setPage] = useState<string | null>(null);
  return (
    <Workspace library={library} current={page} onOpen={setPage}>
      {page ? <DocumentPage storageKey={page} repository={documents} /> : null}
    </Workspace>
  );
}
```

While `current` is `null`, it opens the last page, or makes the first one. On a phone the sidebar is a drawer. Everything works with the keyboard: Ctrl K to search, the arrow keys to choose, Alt with an arrow key to move, F2 to rename, Ctrl Z to undo.

| Option | What it does |
| --- | --- |
| `library` | Where the list of pages is stored. |
| `current`, `onOpen` | Which page is open. |
| `onTitle` | The title of the open page, for example for the browser tab. |
| `address` | `(key) => address`. Adds “Open in a new tab” and “Copy link”. |
| `publicAddress` | `(name) => address`. Lets people make a page public, see below. |
| `header`, `footer` | What is at the top and at the bottom of the sidebar. |
| `importPages` | `{ documents }`. Adds “Import from Notion”. |

### Store the sidebar on your server

`sqlWorkspace` stores pages, texts, versions and the search in one SQLite file or in Postgres, and makes its tables on first use. It replaces the `store` of “Store documents on your server” above:

```ts
// lib/workspace.ts
import { DatabaseSync } from 'node:sqlite';
import { sqliteDatabase, sqlWorkspace } from 'heroui-editor-page/server';

export const workspace = sqlWorkspace(sqliteDatabase(new DatabaseSync('notes.db')));
```

For Postgres, use `postgresDatabase(new Pool({ connectionString: process.env.DATABASE_URL }))` with `Pool` from `pg`. For SQLite, `better-sqlite3` and `bun:sqlite` work as well.

Then add an address for the list of pages. `userFrom` is your own login and returns the person or `null`:

```ts
// app/api/pages/route.ts
import { libraryRequests } from 'heroui-editor-page/server';
import { userFrom } from '@/lib/login';
import { workspace } from '@/lib/workspace';

export const POST = libraryRequests({
  async library(request) {
    const user = await userFrom(request);
    return user && workspace.library(user.id, { by: user.name });
  },
});
```

In `app/api/documents/route.ts`, use the same storage and check whose page it is:

```ts
const handle = documentRequests({
  store: workspace.documents,
  async allow({ key, request }) {
    const user = await userFrom(request);
    return !!user && workspace.owns(user.id, key);
  },
});
```

On the page, use `serverLibrary('/api/pages')` and `serverDocuments('/api/documents')`.

To store it somewhere else, write the eleven methods of `PageLibrary` yourself and pass them as `library`: `list`, `recent`, `search`, `create`, `change`, `move`, `copy`, `trash`, `restore`, `trashed` and `erase`. The comments of the type say what each of them returns. Three more are optional: `templates`, `saveTemplate` and `removeTemplate`. Without them, saved templates stay in the browser.

`sqlWorkspace(database, { onTemplate })` tells you about each template that is saved or deleted, in the same transaction. Files that only a template still shows are needed as long as it is there.

### Make a page public

With `publicAddress` there is a switch under the share button. Every public page has an address of its own that nobody can guess. Switched off, it is gone at once. Switched on again, it has the same address.

```tsx
// app/p/[address]/page.tsx
import { PublishedPage } from 'heroui-editor-page/reader';
import { notFound } from 'next/navigation';
import { workspace } from '@/lib/workspace';

type Address = { params: Promise<{ address: string }> };

export default async function Published({ params }: Address) {
  const { address } = await params;
  const page = await workspace.published(address, { address: (name) => `/p/${name}` });
  if (!page) notFound();
  return <PublishedPage document={page.document} within={page.within} />;
}
```

`published` returns only what readers may have. A page inside becomes a link once it is public too. If it is not, not even its title is sent. `PublishedPage` does not load the editor.

If you would rather start with a complete app, with accounts, pictures and deployment, run `npx heroui-editor-pro create my-notes`.

## Inside an app with a sidebar

Give the page a panel that scrolls. It measures the panel, so nothing else is needed:

```tsx
<div className="flex h-dvh">
  <nav className="w-60 shrink-0">…</nav>
  <main className="min-w-0 flex-1 overflow-y-auto">
    <DocumentPage storageKey="notes/first" />
  </main>
</div>
```

## What is saved, and when

- A save follows 1.2 seconds after typing stops, and when the window closes or Ctrl+S or Cmd+S is pressed.
- Text that was not saved yet survives a refresh of the same tab. Pages kept in this browser are saved offline too. With your own server, offline changes are saved after reconnecting.
- When the server refuses a page because it is too large (status 413), the writer is told so. Once the page is smaller, it saves by itself.
- When two windows change the same page, the first save wins and the other text is kept as a separate copy that can be compared and restored.
- For the last half hour, the history keeps one version a minute, and the last one of every window. Older versions are kept further apart. Named versions and the text from before a restore always stay.
- What could not be saved is tried again by itself after 5 seconds, then after longer pauses of up to a minute, and at once when the writer comes back to the window. A window that somebody leaves saves at once.
- Before you sign somebody out, call `await saveDocuments()`. It saves everything in this window and returns `false` if something could not be saved.
- A restore adds a new version. The text that was on the page before stays in the history.
- When a window closes before its last save arrives, the text stays in that browser and is saved the next time the page is opened there. Keep this in mind for shared computers.
- The name on a version or comment is the one the browser sent. It tells people who wrote something, and proves nothing.

## Word, PDF and Markdown

The menu at the top right writes the page to a file. The same function works without the page, also on a server:

```ts
import { exportDocument } from 'heroui-editor-page/export';
import { loadForReaders } from 'heroui-editor-page/server';
import { store } from '@/lib/documents';

const page = await loadForReaders(store, 'notes/first');
const file =
  page &&
  (await exportDocument(page.body, { format: 'pdf', title: page.title, pageSize: 'Letter' }));
```

`format` is `pdf`, `docx` or `markdown`. Fonts for Latin, Chinese, Arabic and Hebrew text are included and load when the first PDF is written. A database becomes a table of the view it was left in; `locale` sets how its dates and numbers are written.

| Option | What it does |
| --- | --- |
| `title`, `showTitle`, `author`, `date` | The title at the top, and the details stored in the file. |
| `fileName` | Name without extension. The title by default. |
| `pageSize`, `landscape`, `margin` | `A4` or `Letter`, turned or not, and the margin in millimeters, 20 by default. |
| `header`, `footer`, `pageNumbers` | Lines on every page. Page numbers are on by default. |
| `colors` | Colours of your theme, as CSS values. |
| `onProgress`, `signal` | Tells how far it is, and stops it with an `AbortSignal`. |

On a server, a picture from another address is left out and its description and address are written instead, because whoever writes the document chooses the address, and it could be one inside your network. Pass `loadImage: (address) => Promise<Blob | null>` to include pictures, and fetch only addresses you trust. Pictures kept in the document, and those of your own site when you set `baseUrl`, are always included.

## Your own colours and fonts

Every colour and corner comes from HeroUI theme variables. Set them after the imports, and the page and its menus follow:

```css
:root {
  --accent: oklch(0.55 0.17 160);
  --accent-foreground: white;
  --radius: 0.375rem;
  --font-sans: var(--font-inter), sans-serif;
}
.dark {
  --accent: oklch(0.72 0.15 160);
  --accent-foreground: black;
}
```

Dark mode is HeroUI's own: `<html class="dark" data-theme="dark">`. `--font-heading` and `--font-mono` change the other two fonts.

The app has to load the font itself. In Next.js, `next/font` does that and sets `--font-inter`:

```tsx
// app/layout.tsx
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
```

Elsewhere, load it with `@font-face` or a package such as Fontsource, and write its name: `--font-sans: "Inter", sans-serif`.

## Change the source

Edit `src` in the folder that `install` made, run `bun run typecheck` and `bun run test`, then `bun run pack` to build a new `.tgz`. Copy it over the one in your `vendor/` and install it again. Later versions merge into it with [`update`](#updates), and your changes stay.

Where to look:

| To change | Look at |
| --- | --- |
| A line in the `/` menu | Add one without touching the source: `defineCommand` from `heroui-editor/extend`, passed as `editor={{ extensions: [command] }}`. Typing finds its label and its `keywords`. The other lines come from `heroui-editor`; `src/page/block-menu.tsx` only draws them. |
| Which blocks can be added | Pass `blocks` to the `Editor` in `src/page/canvas.tsx`, and in `src/database/view/row-body.tsx` for the page of a database row. |
| Where documents are kept | No change to the source: pass your own `repository`. `DocumentRepository` in `src/storage/versions.ts` says what it has to do, and `src/storage/remote.ts` is one for a server. |
| Texts and languages | `src/i18n/` |
| Word, PDF and Markdown files | `src/export/` |

This leaves out the toggle, for example. It is gone from the menu and from pasted text, and saved documents still show theirs. Pages imported from Notion keep their toggles too, unless you also change `toggles` in `src/import/notion/html.ts`:

```tsx
import { Editor, blockIds, type EditorProps } from 'heroui-editor';

const blocks = blockIds.filter((id) => id !== 'collapsible');
```

`blockIds` has all names. The toggle is `collapsible` and the line between two parts is `divider`.

## Not included

Live collaboration and AI writing are not part of this package. Tested versions are in [COMPATIBILITY.md](COMPATIBILITY.md).
