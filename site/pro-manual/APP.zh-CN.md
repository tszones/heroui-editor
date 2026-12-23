# 笔记

一个能部署的 Notion 式应用：注册登录、侧边栏里的页面树、搜索、废纸篓、模板、图片、公开页面。用 Next.js 和 HeroUI Editor Pro 做成，代码都在这个文件夹里，归你改。[English](README.md)

## 在自己的电脑上运行

需要 Node.js 22.13 或更新的版本。不用装数据库，也不用注册任何服务。

```sh
npm install
npm run dev
```

打开 http://localhost:3000 ，注册一个账号就能写。账号、页面和图片都在 [`data`](#数据在哪里) 文件夹里。

把整个文件夹放进你自己的 Git 仓库，`vendor` 也要一起提交。`data` 和 `.env` 不会被提交。

## 部署

有硬盘的服务器就能跑，用 Docker 或者只用 Node.js 都行。先把文件夹放到服务器上，比如用 `git clone`。

### Docker

```sh
docker compose up -d --build
```

打开服务器的 3000 端口。要换端口，在 `compose.yaml` 旁边的 `.env` 里写 `PORT=8080`，再运行一次这条命令。

应用出错退出或者服务器重启以后，会自己再启动。写的内容存在一个卷里，重新构建不会丢。

### 自己的域名和证书

把域名指向服务器，开放 80 和 443 端口。然后在 `compose.yaml` 旁边新建两个文件。第一个是 `.env`：

```sh
APP_URL=https://notes.example.com
TRUSTED_PROXIES=172.16.0.0/12,192.168.0.0/16
```

第二个是 `compose.override.yaml`。它加上 [Caddy](https://caddyserver.com)，证书由 Caddy 申请和续期：

```yaml
services:
  notes:
    # 只有 Caddy 能连到应用。
    ports: !reset []

  caddy:
    image: caddy:2
    command: caddy reverse-proxy --from notes.example.com --to notes:3000
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - certificates:/data
    restart: unless-stopped

volumes:
  certificates:
```

再运行一次 `docker compose up -d --build`，打开你的域名。从这时起只能在这个网址登录：`APP_URL` 用 `https://` 开头时，登录状态不会在没有加密的连接里发送。

服务器上已经有反向代理时，不用第二个文件，把域名转到 3000 端口就行。在 `.env` 里写 `PORT=127.0.0.1:3000`，就只有同一台服务器上的代理能连到应用。

### 不用 Docker

```sh
npm ci
npm run build
npm start
```

想让 systemd 一直运行它，新建 `~/.config/systemd/user/notes.service`。`%h/` 后面写应用所在的文件夹，`/usr/bin/node` 换成 `which node` 显示的路径：

```ini
[Unit]
Description=Notes

[Service]
WorkingDirectory=%h/my-notes
ExecStart=/usr/bin/node node_modules/next/dist/bin/next start --port 3000
Restart=always

[Install]
WantedBy=default.target
```

```sh
systemctl --user enable --now notes
loginctl enable-linger
```

有了第二条命令，你退出服务器以后它还在运行。同一台服务器上有反向代理时，写上 `TRUSTED_PROXIES=127.0.0.1`，把域名转到 3000 端口。

### 改了代码以后

用 Docker 时，再运行一次 `docker compose up -d --build`。不用 Docker 时：

```sh
npm ci
npm run build
systemctl --user restart notes
```

### 还要知道的

- 默认的数据库是一个文件，所以只运行一份应用。要同时运行几份，需要 Postgres、存图片的存储桶，还有同一个 `APP_SECRET`。
- 没有硬盘的平台也要同时用 Postgres 和存储桶。我们只在自己的服务器上试过。
- 数据放在服务器本机的硬盘上，不要放在网络硬盘上。

## 设置

都写在 `.env` 里，都可以不填。例子在 `.env.example`。改完以后运行 `docker compose up -d`，或者重新启动应用。

| 名字 | 作用 |
| --- | --- |
| `APP_URL` | 别人打开的网址。 |
| `SIGN_UP` | 写 `closed` 就不能再注册新账号。 |
| `TRUSTED_PROXIES` | 前面的反向代理的网段。填了以后，登录和注册的次数按每个地址单独限制。不填时所有地址合在一起算，每分钟最多注册 20 个账号。 |
| `PORT` | 用 Docker 时服务器上的端口，默认 3000。 |
| `DATABASE_URL` | 改用 [Postgres](#换成-postgres)。 |
| `S3_BUCKET_URL`、`S3_REGION`、`S3_ACCESS_KEY_ID`、`S3_SECRET_ACCESS_KEY` | 把[图片存进存储桶](#图片存进存储桶)。 |
| `PICTURE_SPACE_MB` | 一个账号的图片最多占多少空间，默认 2048。 |
| `DATA_FOLDER` | 不用 Docker 时数据放在哪里，默认 `data`。 |
| `APP_SECRET` | 给登录状态签名。不填时自动生成，存在数据文件夹里。 |

自己一个人用时，先注册好账号，再写上 `SIGN_UP=closed`。

## 数据在哪里

都在一个文件夹里：在你的电脑上是 `data`；在容器里是 `/data`，它是一个卷。

| 文件 | 内容 |
| --- | --- |
| `app.db`、`app.db-wal`、`app.db-shm` | 账号、页面和所有历史版本。三个文件要放在一起。 |
| `files` | 图片。 |
| `secret` | 给登录状态签名。 |

### 备份

先停下应用，复制整个文件夹，再启动：

```sh
docker compose stop
docker compose cp notes:/data ../notes-backup
docker compose start
```

应用会停几秒。正在写的人可以接着写，恢复以后文字会存上。每次备份用一个新的文件夹，并且不要公开：里面有所有人的页面。

不用 Docker 时，停下应用，复制 `data`。

### 搬到另一台服务器

把应用、`.env` 和备份都放到新服务器上，在应用的文件夹里运行：

```sh
docker compose create --build
docker compose cp ../notes-backup/. notes:/data
docker compose run --rm --user root notes chown -R node:node /data
docker compose start
```

在自己电脑上写的内容也这样放到网上：先停下电脑上的应用，再把 `../notes-backup/.` 换成 `./data/.`。

要在别人开始用新服务器之前做。想在同一台服务器上回到某个备份，先用 `docker compose down --volumes` 删掉现在的数据。

卷的名字以文件夹的名字开头，比如 `my-notes_data`。文件夹改名以后，Docker 会用一个新的空卷，原来的卷还在，名字不变。

### 换成 Postgres

最好在开始用之前决定：已经写的内容不会搬到新的数据库。

```sh
DATABASE_URL=postgres://user:password@db.example.com:5432/notes
```

重新启动应用，有人打开时它会自己建表。在容器里，`localhost` 指容器自己，所以要写数据库服务器的名字。

想让 Postgres 和应用一起运行，把它写进 `compose.override.yaml`。它的地址是 `postgres://postgres:<密码>@postgres:5432/notes`：

```yaml
services:
  postgres:
    image: postgres:18
    environment:
      POSTGRES_DB: notes
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres:/var/lib/postgresql
    restart: unless-stopped

volumes:
  postgres:
```

`POSTGRES_PASSWORD` 也写进 `.env`。图片和签名用的 `secret` 还在数据文件夹里，所以两边都要备份：

```sh
docker compose exec postgres pg_dump -U postgres notes > ../notes.sql
```

### 图片存进存储桶

```sh
S3_BUCKET_URL=https://s3.eu-central-1.amazonaws.com/my-notes
S3_REGION=eu-central-1
S3_ACCESS_KEY_ID=…
S3_SECRET_ACCESS_KEY=…
```

S3 和兼容 S3 的服务都可以。桶保持私有：每张图片都由应用读取，并检查谁能看。已经在 `files` 里的图片不会自己搬过去，用原来的文件名复制进桶里就行。

## 换成自己的登录

应用自带邮箱和密码的账号，用 [Better Auth](https://better-auth.com) 做成。有两种改法。

### 用你已有的登录

谁在使用，只由一个函数决定：`lib/login.ts` 里的 `userOf`。它拿到请求头，返回这个人，或者 `null`。其他地方都问它，所以整个文件都可以换掉。下面的例子去问你的另一个应用，这个 Cookie 是谁的：

```ts
// lib/login.ts
import { headers } from 'next/headers';
import { cache } from 'react';

export type User = { id: string; name: string; email: string };

export async function userOf(sent: Headers): Promise<User | null> {
  const answer = await fetch('https://example.com/api/me', {
    headers: { cookie: sent.get('cookie') ?? '' },
    cache: 'no-store',
  });
  if (!answer.ok) return null;
  const { id, name, email } = await answer.json();
  return { id, name, email };
}

export const currentUser = cache(async () => userOf(await headers()));
```

同一个人的 `id` 必须永远不变，因为页面归它所有。浏览器还要把另一个应用的 Cookie 也发到这里：网址是 `notes.example.com` 时，那个应用要把 Cookie 设给 `.example.com`。

然后去掉原来的登录：

1. 删掉 `app/sign-in`、`app/sign-up`、`app/api/auth`、`components/sign-form.tsx`、`lib/account.ts`、`lib/guard.ts`、`lib/login-dialect.ts`、`scripts` 文件夹，还有 `Dockerfile` 里复制 `scripts` 的那一行。
2. 在 `app/page.tsx` 和 `app/pages/[key]/page.tsx` 里，把 `/sign-in` 换成你的登录地址。
3. 在 `components/space.tsx` 里，删掉请求 `/api/auth/get-session` 的那个 `useEffect`。
4. 在 `components/account.tsx` 里，删掉「修改密码」，把「退出登录」转到你自己的地址。前面的 `await saveDocuments()` 要留着，这样最后几个字也能存上。
5. 运行 `npm uninstall better-auth @better-auth/kysely-adapter`，再运行 `npm run typecheck`，它会指出还有哪里没改。

这以后 `SIGN_UP`、`APP_SECRET` 和 `TRUSTED_PROXIES` 就没有用了。限制猜密码的次数，由你自己的登录负责。

### 再加一种登录方式

支持 OpenID Connect 的服务都能和密码登录放在一起，比如公司的账号。先填好 `APP_URL`，在自己电脑上也要填，再到那个服务里登记这个地址：`https://notes.example.com/api/auth/callback/company`。

把这个服务加进 `lib/login.ts` 里 `options()` 返回的内容：

```ts
// import { genericOAuth } from 'better-auth/plugins';
plugins: [
  genericOAuth({
    config: [
      {
        providerId: 'company',
        discoveryUrl: 'https://login.example.com/.well-known/openid-configuration',
        clientId: process.env.LOGIN_CLIENT_ID ?? '',
        clientSecret: process.env.LOGIN_CLIENT_SECRET,
        scopes: ['openid', 'email', 'profile'],
        disableSignUp: !isSignUpOpen(),
      },
    ],
  }),
],
```

在 `lib/guard.ts` 里放行它的两个地址。不在这个清单里的都会被拒绝：

```ts
const open: Record<string, readonly string[]> = {
  GET: ['get-session', 'callback/company'],
  POST: ['sign-in/social', 'sign-in/email', 'sign-up/email', 'sign-out', 'change-password'],
};
```

再给 `components/sign-form.tsx` 加一个按钮：

```tsx
async function askCompany() {
  const response = await fetch('/api/auth/sign-in/social', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ provider: 'company', callbackURL: '/', errorCallbackURL: '/sign-in' }),
  });
  if (response.ok) location.assign((await response.json()).url);
}

<Button variant="secondary" fullWidth onPress={askCompany}>
  用公司账号登录
</Button>
```

已经用密码注册过的邮箱，不能再用这种方式登录。这样别人就不能借它拿走账号，所以要在大家注册之前加好。

### 有人忘了密码

这个应用不发邮件。在服务器上运行：

```sh
docker compose exec notes node scripts/password.mjs maya@example.com
```

不用 Docker 时是 `npm run password -- maya@example.com`。它会问新密码，然后让这个账号在所有设备上退出。

## 名字、颜色和语言

- **名字**：`lib/words.ts` 里的 `app`，每种语言一处。
- **图标**：把名叫 `icon.png` 的文件放进 `app` 文件夹。
- **颜色**：写在 `app/globals.css` 末尾，所有的 [HeroUI 主题变量](https://heroui.com/docs/react/getting-started/theming)都能用。
- **语言**：应用有十种语言，先用浏览器的那一种。要去掉一种，在 `lib/words.ts` 里删掉 `languages` 里的那一行，和下面 `words` 里它的名字。

```css
:root {
  --accent: oklch(0.52 0.11 190);
  --accent-foreground: white;
}
.dark {
  --accent: oklch(0.72 0.11 190);
  --accent-foreground: black;
}
```

## 谁能看到什么

- 每个账号只有自己的页面。别人的页面、图片和历史版本，对其他账号来说都不存在。
- 点「分享」里的开关，页面才公开。拿到链接的人不用登录就能看，但看不到评论、改稿建议、历史版本和作者。
- 里面的子页面不会一起公开。没公开的，连标题也不会出现。
- 关掉开关，或者放进废纸篓，链接和里面的图片马上打不开。再打开时还是原来的链接。

## 用的时候会遇到的

- **断网时**，已经打开的页面还能接着写。文字先留在浏览器里，连上以后自己存回去。打开别的页面、新建、移动和删除都需要网络。
- **两台设备同时写同一页**，谁的字都不会丢，但这不是多人实时协作：先存的那份留在页面上，另一份变成副本，可以对比，再选用哪一份。一台设备正在写、另一台改了页面名字，也会出现这样的副本。
- **废纸篓**会把里面的子页面一起收走，恢复时也一起回来。废纸篓里的页面只能看。在那里删掉的，就找不回来了。
- **在手机上**，从屏幕左边向右滑，打开页面列表；按住页面的名字，可以拖动它。

## 去掉用不到的部分

| 部分 | 怎么去掉 |
| --- | --- |
| 注册新账号 | `SIGN_UP=closed` |
| 公开页面 | 删掉 `components/space.tsx` 里的 `publicAddress` 和文件夹 `app/p`。 |
| 从 Notion 导入 | 删掉 `components/space.tsx` 里的 `importPages`。 |
| 模板 | 在 `components/space.tsx` 里给 `DocumentPage` 加上 `templates={false}`。 |

## 文件在哪里

| 文件 | 内容 |
| --- | --- |
| `components/space.tsx` | 侧边栏和打开的页面。 |
| `components/sign-form.tsx`、`components/account.tsx` | 登录、注册和账号菜单。 |
| `app/p/[address]/page.tsx` | 公开的页面，不加载编辑器。 |
| `app/api` | 页面、文档、图片和登录的地址。 |
| `lib/login.ts`、`lib/guard.ts` | 账号，和登录次数的限制。 |
| `lib/notes.ts`、`lib/files.ts` | 页面和图片存在哪里，谁能打开。 |
| `lib/words.ts` | 界面文字。加一种语言就写在这里。 |
| `app/globals.css` | 颜色和主题。 |

用到的开源软件和许可证在 `LICENSES.md` 里。

## 更新编辑器

```sh
npx heroui-editor-pro@latest update
```

在这个文件夹里运行。它只换 `vendor` 里的安装包，不动你的代码。这个应用以后出新版本，也不会改你的。
