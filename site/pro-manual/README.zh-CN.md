# HeroUI Editor Pro

一个完整的 React + HeroUI 文档页面：封面、图标、标题、目录、评论、改稿建议、自动保存和历史版本，围绕同一个块编辑器。[English](README.md)

使用前需要购买，见 [LICENSE](LICENSE)。

## 安装

你的项目需要 React 19 和 Tailwind CSS 4。在项目文件夹里运行：

```sh
npx heroui-editor-pro login
npx heroui-editor-pro add
```

`add` 把安装包放进 `vendor/`，再用项目自己的 npm、pnpm、Yarn 或 Bun 安装；没有 HeroUI 3 时会一起装上。把 `vendor/` 提交到仓库，同事和 CI 就会装到同一个版本。在 CI 里设置 `HEROUI_EDITOR_PRO_TOKEN`，不用运行 `login`。更新时运行 `npx heroui-editor-pro@latest update`。

加载 Tailwind CSS 的样式文件里要有这几行，顺序不变。刚新建的项目，用它们换掉整个文件：Next.js 是 `app/globals.css`，Vite 是 `src/index.css`。模板自带的颜色和排版会盖住 HeroUI 的。

```css
@import "tailwindcss";
@import "@heroui/styles";
@import "heroui-editor-page/styles.css";
```

显示一个页面。在 Next.js 里可以直接写进 `app/page.tsx`。项目里有 `src/` 文件夹时，这里和下面的 `app/`、`lib/` 都放在 `src/` 里面：

```tsx
import { DocumentPage } from 'heroui-editor-page';

export default function Notes() {
  return <DocumentPage storageKey="notes/first" locale="zh" user={{ name: '林夏' }} />;
}
```

打开就能写。接上你自己的存储之前，内容保存在当前浏览器里。

<details>
<summary>手动安装</summary>

在[购买记录](https://heroui-editor.tszones.com/purchases)里下载归档，把里面的 `.tgz` 文件复制到 `vendor/`，然后安装。项目里没有 `@heroui/react` 和 `@heroui/styles` 时一起装：

```sh
npm install ./vendor/heroui-editor-page-1.0.1.tgz
```

`pnpm add`、`yarn add`、`bun add` 用同样的路径。不要把整个归档解压到应用里，否则它的源码也会被你的类型检查读到。

</details>

## 源码和示例

```sh
npx heroui-editor-pro install --dir heroui-editor-pro
cd heroui-editor-pro
bun install --frozen-lockfile --ignore-scripts
bun run dev
```

示例里有示例文档、5 套主题和中英文。这个文件夹要放在你的应用外面。

## `DocumentPage` 的选项

| 选项 | 作用 |
| --- | --- |
| `storageKey` | 每篇文档一个。多人共用浏览器时，把账号也写进去。 |
| `initialDocument` | 从没保存过的文档显示什么。用 `createDocument({ title })` 开始。 |
| `repository` | 文档存在哪里，默认是当前浏览器。 |
| `user`、`people` | 谁在写，以及顶部和评论旁显示的人：`{ name, avatar? }`。 |
| `readOnly` | 能看评论和历史，不能改。 |
| `locale` | `en` 或 `zh`。其他语言或自己的措辞用 `messages` 和 `editorMessages`。 |
| `uploadImage` | `(file) => Promise<地址>`。不填时，图片压缩后存进文档。 |
| `shareLink` | `(document) => 地址`，填了才有分享按钮。 |
| `navigation`、`actions` | 放进左右两条顶栏的自定义控件。 |
| `editor` | 提及、嵌入、自定义块等 `heroui-editor` 选项。 |
| `saveDelay` | 停止打字多久后保存，默认 1200 毫秒。 |

## 存到自己的服务器

一共三个文件，下面以 Next.js 为例。先是页面：

```tsx
// app/notes/page.tsx
'use client';

import { DocumentPage, serverDocuments } from 'heroui-editor-page';

// 写在组件外面。写在里面的话，每次渲染都会重新打开页面。
const documents = serverDocuments('/api/documents');

export default function Notes() {
  return <DocumentPage storageKey="notes/first" repository={documents} locale="zh" />;
}
```

然后是它访问的地址：

```ts
// app/api/documents/route.ts
import { documentRequests } from 'heroui-editor-page/server';
import { store } from '@/lib/documents';

const handle = documentRequests({
  store,
  // 在这里写你的登录检查。写好之前，只有你自己的电脑能用。
  allow: () => process.env.NODE_ENV === 'development',
});

export { handle as GET, handle as PATCH, handle as POST };
```

`allow` 收到 `{ key, action, request }`：哪篇文档、`read` 还是 `write`、带着 Cookie 的请求。`key` 来自浏览器，所以要检查它属不属于这个人。比如每个 `storageKey` 都用账号开头，`userFrom` 是你自己的登录：

```ts
allow: async ({ key, request }) => {
  const user = await userFrom(request);
  return !!user && key.startsWith(`${user.id}/`);
},
```

能读这个地址的人，也会拿到评论和全部历史版本，所以不要把它开放给读者。读者有[自己的页面](#分享给别人看)。想返回 403 以外的结果，就返回一个 `Response`。

最后是数据库。这里用 Postgres，先运行 `npm install pg` 和 `npm install -D @types/pg`：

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
      // 同一篇文档的两次保存要一个等另一个。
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
<summary>换成 SQLite</summary>

运行 `npm install better-sqlite3` 和 `npm install -D @types/better-sqlite3`。第一次启动时会自动建表。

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

把 `documents.db*` 写进 `.gitignore`，不然页面内容会提交进仓库。

</details>

`documentRequests` 接收标准的 `Request`，返回 `Response`，所以不用 Next.js 也能用。Hono 里这样写：`app.on(['GET', 'POST', 'PATCH'], '/api/documents', (c) => handle(c.req.raw))`。

- 打不开或存不上时，浏览器控制台里写着原因，比如服务器回了 403 还是 500。
- 不传 `uploadImage` 时，图片存在文档里。很多托管平台拒绝几 MB 以上的请求，所以图片最好传到你自己的文件存储。下面的 `/api/images` 是你自己的地址，存好文件后返回 `{ url }`：

```tsx
uploadImage={async (file) => {
  const response = await fetch('/api/images', { method: 'POST', body: file });
  if (!response.ok) throw Error(`The image was not stored: ${response.status}`);
  return (await response.json()).url;
}}
```

- 想用别的接口格式，就自己实现 `DocumentRepository` 的几个方法。`heroui-editor-page/server` 里的 `applyWrite` 会算出一次保存要存哪些内容。

## 分享给别人看

填了 `shareLink` 才有分享按钮。页面存在自己的服务器上时，给读者一个短链接，内容会跟着页面更新：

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

// 只有写在这里的页面，别人才打得开。
const shared = new Map([['winter-menu', 'notes/first']]);

type Address = { params: Promise<{ id: string }> };

async function Shared({ params }: Address) {
  const key = shared.get((await params).id);
  const page = key ? await loadForReaders(store, key) : null;
  return page ? <DocumentReader document={page} locale="zh" /> : notFound();
}

export default function Read(props: Address) {
  return (
    <Suspense>
      <Shared {...props} />
    </Suspense>
  );
}
```

`loadForReaders` 只返回读者该看到的内容，没有评论、改稿建议、历史版本和作者名字。不要把 `/api/documents` 或 `serverDocuments().load()` 返回的内容发给读者：上面这些全在里面，只是 `DocumentReader` 没有显示。不用 Next.js 时，让服务器的一个地址返回 `loadForReaders(store, key)` 的结果。文档来自别处时，发送 `forReaders(document)`。

没有服务器时，`packDocument` 把整页内容放进链接，同样不带评论和建议。读的人不用登录，也不需要存储：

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
  if (page === null) return <p>这个链接不完整。</p>;
  return page ? <DocumentReader document={page} locale="zh" /> : null;
}
```

这种链接里是生成那一刻的内容。一页较长的文字大约 3,000 个字符；存在文档里的图片，每张会再加 1 万到 10 万多个字符，很多聊天和邮件软件会把它截断。超过 8,000 个字符时，分享框里会提醒。用 `uploadImage` 可以让图片不进链接。

## 多个页面

`PagesMenu` 列出当前浏览器里的页面，可以新建、复制和删除：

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
      locale="zh"
      navigation={
        <PagesMenu documents={documents} prefix="notes/" current={current} onOpen={setCurrent} />
      }
    />
  );
}
```

用自己的服务器时，传入的对象还要有 `list` 和 `remove`。

## 放进带侧栏的应用

给页面一个会滚动的区域就行，它会自己量这个区域的大小：

```tsx
<div className="flex h-dvh">
  <nav className="w-60 shrink-0">…</nav>
  <main className="min-w-0 flex-1 overflow-y-auto">
    <DocumentPage storageKey="notes/first" />
  </main>
</div>
```

## 什么时候保存

- 停止打字 1.2 秒后、关闭窗口时、按 Ctrl+S 或 Cmd+S 时保存。
- 还没保存的字，刷新同一个标签页不会丢。存在浏览器里的页面，离线时照样保存；用自己的服务器时，离线写的内容联网后自动保存。
- 页面太大、被服务器拒绝时（状态码 413），写的人会看到原因。改小以后会自动保存。
- 两个窗口同时改一页时，先保存的成为正式版本，另一份留作单独的副本，可以对比和恢复。
- 恢复旧版本会新增一个版本，恢复前的内容仍在历史里。

## Word、PDF 和 Markdown

右上角的菜单可以把页面存成文件。同一个函数也能脱离页面使用，在服务器上也可以：

```ts
import { exportDocument } from 'heroui-editor-page/export';

const file = await exportDocument(document.body, { format: 'pdf', title: document.title });
```

`format` 可以是 `pdf`、`docx` 或 `markdown`。拉丁文、中文、阿拉伯文和希伯来文的字体已经带上，第一次写 PDF 时才加载。可以设置纸张、页边距、页眉、页脚、颜色、进度和取消。

## 换成自己的颜色和字体

颜色和圆角全部来自 HeroUI 主题变量。写在引入样式的后面，页面和菜单都会跟着变：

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

深色模式用 HeroUI 自己的写法：`<html class="dark" data-theme="dark">`。另外两种字体用 `--font-heading` 和 `--font-mono` 设置。

字体要由你的应用自己加载。在 Next.js 里用 `next/font`，它会设好 `--font-inter`：

```tsx
// app/layout.tsx
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
```

不用 Next.js 时，用 `@font-face` 或 Fontsource 这类包加载，再写上字体的名字：`--font-sans: "Inter", sans-serif`。

## 改源码

在 `install` 下载的文件夹里改 `src`，运行 `bun run typecheck` 和 `bun run test`，再用 `bun run pack` 打出新的 `.tgz`，覆盖你项目 `vendor/` 里的那个，再装一次。

## 不包含

不包含多人实时协作、AI 写作和数据库视图。测试过的版本见 [COMPATIBILITY.md](COMPATIBILITY.md)。
