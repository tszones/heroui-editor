# HeroUI Editor Pro

一个完整的 React + HeroUI 文档页面：封面、图标、标题、大纲、评论、修改建议、自动保存和历史版本，围绕同一个块编辑器。[English](README.md)

使用前需要购买，见 [LICENSE](LICENSE)。

## 安装

你的项目需要 React 19 和 Tailwind CSS 4。在项目文件夹里运行：

```sh
npx heroui-editor-pro login
npx heroui-editor-pro add
```

`add` 把安装包放进 `vendor/`，再用项目自己的 npm、pnpm、Yarn 或 Bun 安装；没有 HeroUI 3 时会一起装上。把 `vendor/` 提交到仓库，同事和 CI 就会装到同一个版本。在 CI 里设置 `HEROUI_EDITOR_PRO_TOKEN`，不用运行 `login`。有新版本时，见[更新](#更新)。

用 pnpm 时写明版本号，不写可能会装旧版本：`pnpm dlx heroui-editor-pro@0.2.1 login`，再运行 `pnpm dlx heroui-editor-pro@0.2.1 add`。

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
npm install ./vendor/heroui-editor-page-1.2.0.tgz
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

示例里有示例文档、5 套主题和十种语言。这个文件夹要放在你的应用外面。

## 更新

```sh
npx heroui-editor-pro@latest update
```

用 pnpm 时是 `pnpm dlx heroui-editor-pro@0.2.1 update`。它先列出新版本有什么、会动哪些文件，你同意了才写。

- 在应用里运行：换成新的安装包，并删掉 `vendor/` 里旧的那个。
- 在 `install` 下载的文件夹里运行：把新版本合并进源码，你改过的地方都留着，改了文件名或挪了目录也跟得上。你和新版本改了同一处时，用 Git 那样的冲突标记标出来，并列出文件和行号。

`diff` 只看不写，`undo` 把上一次更新整个撤回，都不需要 Git。源码搬进了自己的项目时，写明文件夹和当时的版本：`update --dir src/editor --from 1.1.0`。以前保存的文档不用转换。放了数据库或现成的块的页面，1.1.0 以前的版本打不开，所以显示页面的地方要一起更新。

## `DocumentPage` 的选项

| 选项 | 作用 |
| --- | --- |
| `storageKey` | 每篇文档一个。多人共用浏览器时，把账号也写进去。 |
| `initialDocument` | 从没保存过的文档显示什么。用 `createDocument({ title })` 开始。 |
| `repository` | 文档存在哪里，默认是当前浏览器。 |
| `user`、`people` | 谁在写，以及顶部、评论旁和打 `@` 时出现的人：`{ name, avatar? }`。 |
| `readOnly` | 能看评论和历史，不能改。 |
| `locale` | 十种语言：`en`、`zh`、`zh-TW`、`ja`、`ko`、`es`、`fr`、`de`、`pt-BR`、`ar`。英文和简体中文以外的，用到时才加载。阿拉伯文的网页要写 `<html lang="ar" dir="rtl">`。 |
| `messages`、`editorMessages` | 换掉其中几句，或者自己加一种语言。 |
| `uploadImage` | `(file) => Promise<地址>`。不填时，图片压缩后存进文档。 |
| `shareLink` | `(document) => 地址`，填了才有分享按钮。 |
| `navigation`、`actions` | 放进左右两条顶栏的自定义控件。 |
| `editor` | 提及、嵌入、自定义块、菜单项等 `heroui-editor` 选项。全部列在 `CanvasOptions` 里，其余的由页面自己设置。`readyBlocks` 和 `exportBlocks` 见[现成的块和自己的块](#现成的块和自己的块)。 |
| `templates` | 新页面可以从哪些模板开始：自己的清单、`{ list, store }`，或者用 `false` 关掉。见[页面模板](#页面模板)。 |
| `saveDelay` | 停止打字多久后保存，默认 1200 毫秒。 |

## 现成的块和自己的块

按钮、步骤、时间线、常见问题、图片组、图表、数字卡、优缺点、人物卡和音频，在 `/` 菜单里单独成一组。款式在块的小工具条里换。Word 和 PDF 里图表是一张图；Markdown 和在服务器上生成的文件里，是一张数字表。

`editor={{ readyBlocks: false }}` 把它们从菜单里去掉，浏览器也不再下载。已经用了这些块的页面照样能打开。

自己的块用 `heroui-editor` 的 `defineBlock` 写。想决定它在文件里的样子，就返回普通的块，用 `make` 来搭：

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

`children` 是作者写的内容。没有写转换时，文件里保留这些文字。在服务器上把同一份传给 `blocks`：`exportDocument(document.body, { format: 'pdf', blocks: { recipe: recipeFile } })`。菜单里的 Markdown 用块自己的 `toMarkdown`，因为它还要能再导入。

## 页面模板

空白页上直接列出四个模板，点「更多模板」能看到全部十二个和真实的预览：会议记录、需求文档、周报、项目计划、决定记录、用户访谈、复盘、故障处理手册、招聘评分、读书笔记、旅行计划、内容日历。页面菜单里的「存成模板」把当前这一页留到下次用。存下来的可以改名、可以删，删了能撤销。

已经写了字的页面不会被盖掉：先问一句，再把模板加在下面。撤销一次就全部收回，标题、图标和封面也一起。

改清单只要一个属性，排在最前面的四个会出现在空白页上：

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

`{{today}}`、`{{today+7}}` 和 `{{me}}` 在使用模板时换成日期和 `user` 的名字，写在数据库的格子里也行；中文里也可以写 `{{今天}}` 和 `{{我}}`。`document` 可以直接是一页内容，也可以是一个函数：它收到当前语言，再去加载。鼠标移上去之前，模板的内容一点也不会下载。

- `templates={false}` 整个关掉。
- 自带的十二页有英文和中文两份。其余八种语言里，名称和界面是翻译好的，正文先用英文。
- 存下来的模板默认在这个浏览器里。用了 [`Workspace`](#侧边栏很多页面) 就跟着页面清单走：`browserLibrary` 按前缀分开，`serverLibrary` 配 `sqlWorkspace` 存在你的服务器上，每人最多 60 个。
- 存成模板时，批注、修改建议和作者的名字都不会带进去。

想存在别的地方，就用 `templates={{ list: templates, store }}` 传三个方法。不写 `list` 就还是自带的十二个；`store` 里没有 `saveTemplate`，就只能用、不能存：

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

其中哪一个出了错，窗口里会提示，正文照常保存。错误带上 `status: 409`，提示的就是「存满了」。

## 文档里的数据库

输入 `/数据库`、`/看板` 或 `/日历`。同一批行可以显示成表格、按选项分列的看板和日历。拖动卡片改的就是那一行，其他视图跟着变，每一步都能撤销。每个视图各自记住筛选、排序、列宽和隐藏的属性。

- 属性有文字、数字、单选、多选、日期、勾选、链接和人员。人员名单来自 `people`；如果给提及传了名单，就用 `editor.mentions`；两个都没有时，可以选 `user`。
- 每一行都能在右侧打开，上面是属性，下面是这一行自己的正文。
- 从 Excel、Numbers、Google 表格或网页粘贴来的内容会变成行，并认出属性的类型。数据库的菜单里可以导入和导出 CSV，中文 Windows 上 Excel 存的文件也能直接读。
- 数据库存在文档里，服务器不用另加数据表或接口。没有数据库的页面不会为它多加载文件。
- 适合一千行以内。不包含关联、汇总和公式。

这个包的 `DocumentReader` 会把数据库显示给读者。如果页面完全不想加载编辑器，可以用 `heroui-editor` 的轻量阅读组件，加上这个包的块：

```tsx
'use client';

import { DocumentReader } from 'heroui-editor/reader';
import type { Body } from 'heroui-editor-page';
import { ReaderLocale, readerBlocks } from 'heroui-editor-page/reader';

export function LightReader({ body }: { body: Body }) {
  return (
    <ReaderLocale locale="zh">
      <DocumentReader document={body} components={readerBlocks} />
    </ReaderLocale>
  );
}
```

发给这种页面的内容用 `forReaders(document).body`。它会去掉所有视图都不显示的行、列和选项，以及行里的评论。视图按一个隐藏的列排序或筛选时，这一列不会发出去，读者只拿到排好的顺序和筛出来的行。筛选用到“今天”时，读者拿到今天前后一天的行；页面整个装在链接里时，以后的行也在里面；但筛选的是隐藏的列时，以生成链接那一刻的结果为准。订阅源、搜索索引这类不认识数据库的程序，用 `withTables(body)` 把它变成当前视图的普通表格。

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

### 谁在写

上面的页面在浏览器里运行，不知道登录的是谁，所以不显示名字。把它拆成两个文件。第一个在你的服务器上运行：读取登录信息，再把名字传下去。`currentUser` 代表你自己的登录，比如用 `next/headers` 的 `cookies()` 读取会话 Cookie 的函数。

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
      locale="zh"
      storageKey={`${user.id}/first`}
      repository={documents}
      user={{ name: user.name }}
    />
  );
}
```

名字显示在标题下面和评论旁边。`allow` 里的检查要留着：跳转只决定访客看到哪个页面，能不能拿到内容由 `allow` 决定。没登录的人不会自动去登录页，要像上面这样自己写。被 `allow` 拒绝的人会看到“你没有权限打开这个页面。”。

## 分享给别人看

`shareLink` 是 `DocumentPage` 的选项，写在 `storageKey` 旁边，填了才有分享按钮。页面存在自己的服务器上时，给读者一个短链接，内容会跟着页面更新：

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

async function read({ params }: Address) {
  const key = shared.get((await params).id);
  return key ? loadForReaders(store, key) : null;
}

export async function generateMetadata(address: Address) {
  return { title: (await read(address))?.title };
}

async function Shared(address: Address) {
  const page = await read(address);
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

要分享很多页面，就把编号存进数据库，不写在 `shared` 里。每个编号用一长串随机字符，别人猜不到；删掉编号，链接就收回了。编号不存在时，读者看到你的“找不到页面”。这时页面已经开始加载，所以 Next.js 返回的状态码是 200，同时告诉搜索引擎不要收录。

`loadForReaders` 只返回读者该看到的内容，没有评论、修改建议、历史版本和作者名字。不要把 `/api/documents` 或 `serverDocuments().load()` 返回的内容发给读者：上面这些全在里面，只是 `DocumentReader` 没有显示。不用 Next.js 时，让服务器的一个地址返回 `loadForReaders(store, key)` 的结果。文档来自别处时，发送 `forReaders(document)`。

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

页面里可以再放页面。菜单按层级列出来，删除一页时，里面的页面会一起删掉。

### 从 Notion 搬进来

在 Notion 里选“导出”，格式选 HTML 并包含子页面，或者选 Markdown 和 CSV。传入 `importPages` 以后，菜单可以直接读这个 `.zip`：

```tsx
<PagesMenu
  documents={documents}
  prefix="notes/"
  current={current}
  onOpen={setCurrent}
  importPages={{ address: (key) => `/pages?page=${encodeURIComponent(key)}`, uploadImage, uploadFile }}
/>
```

- `address` 返回某一页在你应用里的地址，页面之间的链接会用到它。
- `uploadImage` 和 `uploadFile` 保存一个文件并返回它的地址：`(file) => Promise<地址>`。不传时，图片缩小后存在页面里，4 MB 以内的附件也存在页面里，更大的附件会列进清单。

压缩包在浏览器里解开，不会发到任何地方。所有页面都放在一个新页面里，没搬过来的内容也列在那一页，所以可以整个删掉再来一次。中途停止时，已经搬好的页面会留下。评论、权限和自动化不在 Notion 的导出文件里。

用自己的服务器时，传入的对象还要有 `list` 和 `remove`。`serverDocuments` 和 `type LibraryEntry` 都从 `heroui-editor-page` 引入：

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

`/api/pages` 是你自己写的地址，登录检查和 `allow` 里一样。`list` 返回键以 `prefix` 开头的所有页面，最近改过的排在前面。用上面的 Postgres 表时：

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

`remove` 从 `documents` 和 `document_versions` 里删掉这个 `key` 的行。

## 侧边栏：很多页面

`Workspace` 在页面旁边加一条侧边栏：页面树、收藏、最近打开、搜索和废纸篓。拖动可以排序，也可以放进别的页面，每一步都能撤销。在正文里输入 `/页面`，就在这一页里面新建一页。

一个文件就能用。先存在当前浏览器里：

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
    <Workspace library={library} current={page} onOpen={setPage} locale="zh">
      {page ? <DocumentPage storageKey={page} repository={documents} locale="zh" /> : null}
    </Workspace>
  );
}
```

`current` 是 `null` 时，它会打开上次那一页，一页都没有就新建一页。手机上侧边栏收成抽屉。键盘能做完所有事：Ctrl K 搜索，方向键选择，Alt 加方向键移动，F2 改名，Ctrl Z 撤销。

| 选项 | 作用 |
| --- | --- |
| `library` | 页面清单存在哪里。 |
| `current`、`onOpen` | 打开的是哪一页。 |
| `onTitle` | 打开的页面叫什么，可以写进浏览器标签页。 |
| `address` | `(key) => 地址`，填了才有「在新标签页打开」和「复制链接」。 |
| `publicAddress` | `(name) => 地址`，填了才能把页面公开，见下面。 |
| `header`、`footer` | 侧边栏顶部和底部放什么。 |
| `importPages` | `{ documents }`，加上「从 Notion 导入」。 |

### 侧边栏存到自己的服务器

`sqlWorkspace` 把页面、正文、历史版本和搜索存进同一个 SQLite 文件或 Postgres，第一次用时自动建表。它代替上面「存到自己的服务器」里的 `store`：

```ts
// lib/workspace.ts
import { DatabaseSync } from 'node:sqlite';
import { sqliteDatabase, sqlWorkspace } from 'heroui-editor-page/server';

export const workspace = sqlWorkspace(sqliteDatabase(new DatabaseSync('notes.db')));
```

用 Postgres 时换成 `postgresDatabase(new Pool({ connectionString: process.env.DATABASE_URL }))`，`Pool` 来自 `pg`。SQLite 用 `better-sqlite3` 或 `bun:sqlite` 也可以。

再加一个地址给页面清单用。`userFrom` 是你自己的登录，返回当前这个人或 `null`：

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

`app/api/documents/route.ts` 里换成同一个存储，并检查这一页是不是他的：

```ts
const handle = documentRequests({
  store: workspace.documents,
  async allow({ key, request }) {
    const user = await userFrom(request);
    return !!user && workspace.owns(user.id, key);
  },
});
```

页面里换成 `serverLibrary('/api/pages')` 和 `serverDocuments('/api/documents')`。

存在别的地方时，自己实现 `PageLibrary` 的十一个方法，传给 `library` 就行：`list`、`recent`、`search`、`create`、`change`、`move`、`copy`、`trash`、`restore`、`trashed`、`erase`。每个方法该返回什么，写在类型的注释里。另有三个可写可不写：`templates`、`saveTemplate`、`removeTemplate`。不写的话，存下来的模板留在浏览器里。

`sqlWorkspace(database, { onTemplate })` 在每次存下或删掉一个模板时，在同一个事务里告诉你。只剩模板还在用的文件，要等模板删了才能清掉。

### 公开一页

填了 `publicAddress`，分享按钮里就有一个开关。每一页公开后有自己的地址，别人猜不到；关掉马上打不开，再打开还是同一个地址。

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
  return <PublishedPage document={page.document} within={page.within} locale="zh" />;
}
```

`published` 只返回读者该看到的内容。里面的子页面公开了才变成链接，没公开的连标题也不会发出去。`PublishedPage` 不加载编辑器。

想直接要一个完整的应用，带登录、图片和部署，运行 `npx heroui-editor-pro create my-notes`。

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
- 最近半小时，历史里每分钟留一个版本，每个窗口的最后一个版本也会留下；更早的隔得更开。起过名字的版本和恢复之前的内容一直保留。
- 没存上的内容，5 秒后自己再试，之后间隔越来越长，最长一分钟；回到这个窗口时马上再试。离开窗口时马上保存。
- 退出登录前先调用 `await saveDocuments()`。它把这个窗口里的内容都存好，有没存上的就返回 `false`。
- 恢复旧版本会新增一个版本，恢复前的内容仍在历史里。
- 窗口关得太快、最后一次没存上时，内容留在这个浏览器里，下次在这里打开这一页时再保存。多人共用一台电脑时请留意。
- 版本和评论上的名字是浏览器发来的，只用来告诉大家是谁写的，不能当作证明。

## Word、PDF 和 Markdown

右上角的菜单可以把页面存成文件。同一个函数也能脱离页面使用，在服务器上也可以：

```ts
import { exportDocument } from 'heroui-editor-page/export';
import { loadForReaders } from 'heroui-editor-page/server';
import { store } from '@/lib/documents';

const page = await loadForReaders(store, 'notes/first');
const file =
  page &&
  (await exportDocument(page.body, { format: 'pdf', title: page.title, pageSize: 'Letter' }));
```

`format` 可以是 `pdf`、`docx` 或 `markdown`。拉丁文、中文、阿拉伯文和希伯来文的字体已经带上，第一次写 PDF 时才加载。数据库会变成当前视图的表格，其中日期和数字的写法由 `locale` 决定。

| 选项 | 作用 |
| --- | --- |
| `title`、`showTitle`、`author`、`date` | 顶上的标题，和写进文件的作者、日期。 |
| `fileName` | 文件名，不带后缀。默认用标题。 |
| `pageSize`、`landscape`、`margin` | `A4` 或 `Letter`，要不要横向，以及页边距（毫米，默认 20）。 |
| `header`、`footer`、`pageNumbers` | 每一页都有的页眉、页脚和页码。默认有页码。 |
| `colors` | 你的主题颜色，写 CSS 的颜色值。 |
| `onProgress`、`signal` | 显示进度；用 `AbortSignal` 中途停下。 |

在服务器上导出时，别处地址的图片不会去取，文件里写上图片说明和地址。因为地址由写文档的人决定，可能指向你的内网。要带上这些图片，请传入 `loadImage: (address) => Promise<Blob | null>`，只取你信任的地址。存在文档里的图片总会带上；设了 `baseUrl` 时，你自己网站的图片也会带上。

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

在 `install` 下载的文件夹里改 `src`，运行 `bun run typecheck` 和 `bun run test`，再用 `bun run pack` 打出新的 `.tgz`，覆盖你项目 `vendor/` 里的那个，再装一次。以后的新版本用 [`update`](#更新) 合并进来，改动不会丢。

去哪里改：

| 想改什么 | 看哪里 |
| --- | --- |
| `/` 菜单里的一项 | 加一项不用改源码：用 `heroui-editor/extend` 的 `defineCommand`，再传 `editor={{ extensions: [command] }}`。打字能按名称和 `keywords` 找到它。其他项来自 `heroui-editor`，`src/page/block-menu.tsx` 只负责画出来。 |
| 能添加哪些块 | 给 `src/page/canvas.tsx` 里的 `Editor` 传 `blocks`；数据库里每一行自己的页面在 `src/database/view/row-body.tsx`，也要传。 |
| 文档存在哪里 | 不用改源码：传你自己的 `repository`。要实现什么写在 `src/storage/versions.ts` 的 `DocumentRepository`，`src/storage/remote.ts` 是存到服务器的写法。 |
| 文字和语言 | `src/i18n/` |
| Word、PDF 和 Markdown 文件 | `src/export/` |

例如去掉折叠块。菜单里不再有它，粘贴也不会带进来，已经保存的文档照常显示。从 Notion 导入的页面也会保留折叠块，不想要的话，再改 `src/import/notion/html.ts` 里的 `toggles`：

```tsx
import { Editor, blockIds, type EditorProps } from 'heroui-editor';

const blocks = blockIds.filter((id) => id !== 'collapsible');
```

全部名称在 `blockIds` 里。折叠块叫 `collapsible`，分隔线叫 `divider`。

## 不包含

不包含多人实时协作和 AI 写作。测试过的版本见 [COMPATIBILITY.zh-CN.md](COMPATIBILITY.zh-CN.md)。
