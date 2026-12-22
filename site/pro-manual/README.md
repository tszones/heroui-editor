# HeroUI Editor Pro

A complete document page for React and HeroUI: cover, icon, title, outline, comments, suggestions, autosave and version history around one block editor. [简体中文](README.zh-CN.md)

You need a purchase to use it. See [LICENSE](LICENSE).

## Install

Your project needs React 19 and Tailwind CSS 4. In its folder, run:

```sh
npx heroui-editor-pro login
npx heroui-editor-pro add
```

`add` puts the packages into `vendor/` and installs them with npm, pnpm, Yarn or Bun, whichever the project uses. HeroUI 3 is added when it is missing. Commit `vendor/`, so teammates and CI install the same files. In CI, set `HEROUI_EDITOR_PRO_TOKEN` instead of running `login`. For an update, run `npx heroui-editor-pro@latest update`.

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
npm install ./vendor/heroui-editor-page-1.0.1.tgz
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

The example has sample documents, five themes and two languages. Keep this folder outside your app.

## Options of `DocumentPage`

| Option | What it does |
| --- | --- |
| `storageKey` | One key per document. Include the account when people share a browser. |
| `initialDocument` | Content for a document that was never saved. Start from `createDocument({ title })`. |
| `repository` | Where documents live. The default is this browser. |
| `user`, `people` | Who writes, and who is shown at the top and next to comments: `{ name, avatar? }`. |
| `readOnly` | Shows comments and history but changes nothing. |
| `locale` | `en` or `zh`. Pass `messages` and `editorMessages` for other languages or your own wording. |
| `uploadImage` | `(file) => Promise<address>`. Without it, images are scaled down and kept in the document. |
| `shareLink` | `(document) => address`. Adds a Share button. |
| `navigation`, `actions` | Your own controls in the left and right bar. |
| `editor` | Mentions, embeds, custom blocks and other options of `heroui-editor`. |
| `saveDelay` | Pause in typing before a save. 1200 ms by default. |

## Save on your own server

Three files, here for Next.js. First the page:

```tsx
// app/notes/page.tsx
'use client';

import { DocumentPage, serverDocuments } from 'heroui-editor-page';

// Outside the component. Inside, every render would open the page again.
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

## Share a page with readers

`shareLink` adds a Share button. When pages are on your own server, give readers a short link that follows the page:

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

async function Shared({ params }: Address) {
  const key = shared.get((await params).id);
  const page = key ? await loadForReaders(store, key) : null;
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

With your own server, pass an object that also has `list` and `remove`.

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
- A restore adds a new version. The text that was on the page before stays in the history.

## Word, PDF and Markdown

The menu at the top right writes the page to a file. The same function works without the page, also on a server:

```ts
import { exportDocument } from 'heroui-editor-page/export';

const file = await exportDocument(document.body, { format: 'pdf', title: document.title });
```

`format` is `pdf`, `docx` or `markdown`. Fonts for Latin, Chinese, Arabic and Hebrew text are included and load when the first PDF is written. Options cover page size, margins, header, footer, colours, progress and cancelling.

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

Edit `src` in the folder that `install` made, run `bun run typecheck` and `bun run test`, then `bun run pack` to build a new `.tgz`. Copy it over the one in your `vendor/` and install it again.

## Not included

Live collaboration, AI writing and database views are not part of this package. Tested versions are in [COMPATIBILITY.md](COMPATIBILITY.md).
