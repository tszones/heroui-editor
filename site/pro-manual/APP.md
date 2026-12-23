# Notes

A Notion-style app you can deploy: accounts, a tree of pages, search, trash, templates, pictures and public pages. It is made with Next.js and HeroUI Editor Pro. All of its code is in this folder and yours to change. [简体中文](README.zh-CN.md)

## Run it on your computer

You need Node.js 22.13 or later. There is no database to install and no service to sign up for.

```sh
npm install
npm run dev
```

Open http://localhost:3000, create an account and write. Accounts, pages and pictures are in the folder [`data`](#where-the-data-is).

Put the folder into a Git repository of your own, together with `vendor`. `data` and `.env` stay out by themselves.

## Deploy

The app runs on any server with a disk, with Docker or with Node.js alone. Copy the folder to the server first, for example with `git clone`.

### Docker

```sh
docker compose up -d --build
```

Open port 3000 of the server. For another port, write `PORT=8080` into `.env` next to `compose.yaml` and run the command again.

The app starts again by itself after a crash or a restart of the server. What people write is in a volume and stays when you build again.

### Your domain and a certificate

Point the domain to your server and leave ports 80 and 443 open. Then create two files next to `compose.yaml`. The first one is `.env`:

```sh
APP_URL=https://notes.example.com
TRUSTED_PROXIES=172.16.0.0/12,192.168.0.0/16
```

The second one is `compose.override.yaml`. It adds [Caddy](https://caddyserver.com), which gets the certificate and renews it:

```yaml
services:
  notes:
    # Only Caddy reaches the app.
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

Run `docker compose up -d --build` again and open your domain. From now on the app only signs people in there: with an `APP_URL` that starts with `https://`, the session is never sent without encryption.

If the server already has a proxy, leave out the second file and send your domain to port 3000. With `PORT=127.0.0.1:3000` in `.env`, only the proxy on the same server reaches the app.

### Without Docker

```sh
npm ci
npm run build
npm start
```

To keep it running with systemd, create `~/.config/systemd/user/notes.service`. Write the folder of the app after `%h/`, and what `which node` prints instead of `/usr/bin/node`:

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

The second command keeps it running after you sign out of the server. For a proxy on the same server, use `TRUSTED_PROXIES=127.0.0.1` and send your domain to port 3000.

### After you change something

With Docker, run `docker compose up -d --build` again. Without it:

```sh
npm ci
npm run build
systemctl --user restart notes
```

### What else to know

- By default the database is one file, so run one copy of the app. Several copies need Postgres, a bucket for pictures and the same `APP_SECRET`.
- A platform without a disk needs Postgres and a bucket too. We have only tried servers of our own.
- Put the data on a disk inside the server, not on a network drive.

## Settings

They go into `.env`, and all of them are optional. `.env.example` has an example of each. After a change, run `docker compose up -d` or restart the app.

| Name | What it does |
| --- | --- |
| `APP_URL` | The address people open. |
| `SIGN_UP` | With `closed`, nobody can create another account. |
| `TRUSTED_PROXIES` | The networks of the proxies in front, so that the limits on sign-ins and new accounts count every address on its own. Without it all addresses share one limit: 20 new accounts a minute. |
| `PORT` | The port on the server, with Docker. 3000 by default. |
| `DATABASE_URL` | Uses [Postgres](#use-postgres). |
| `S3_BUCKET_URL`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Stores [pictures in a bucket](#pictures-in-a-bucket). |
| `PICTURE_SPACE_MB` | How much space the pictures of one account may take, 2048 by default. |
| `DATA_FOLDER` | Where the data is without Docker, `data` by default. |
| `APP_SECRET` | Signs the sessions. Without it one is made and kept in the data folder. |

If the app is only for you, create your account first and then set `SIGN_UP=closed`.

## Where the data is

Everything is in one folder: `data` on your computer, `/data` in the container, where it is a volume.

| File | What is in it |
| --- | --- |
| `app.db`, `app.db-wal`, `app.db-shm` | Accounts, pages and all of their versions. The three belong together. |
| `files` | The pictures. |
| `secret` | Signs the sessions. |

### Back up

Stop the app, copy the whole folder, start it again:

```sh
docker compose stop
docker compose cp notes:/data ../notes-backup
docker compose start
```

The app is away for a few seconds. Whoever is writing keeps writing, and the text is saved when it is back. Use a new folder for each backup, and keep it private: it has everybody's pages in it.

Without Docker, stop the app and copy `data`.

### Move to another server

Copy the app, `.env` and the backup to the new server. In the folder of the app:

```sh
docker compose create --build
docker compose cp ../notes-backup/. notes:/data
docker compose run --rm --user root notes chown -R node:node /data
docker compose start
```

This also puts online what you wrote on your computer: stop the app there and use `./data/.` instead of `../notes-backup/.`.

Do this before anybody uses the app on the new server. To go back to a backup on the same server, first delete what is there with `docker compose down --volumes`.

The name of the volume starts with the name of the folder, for example `my-notes_data`. If you rename the folder, Docker starts with an empty volume, and the old one stays under its old name.

### Use Postgres

Decide before you start: what you have already written does not move to the new database.

```sh
DATABASE_URL=postgres://user:password@db.example.com:5432/notes
```

Restart the app. It makes its tables when somebody opens it. In a container, `localhost` is the container itself, so write the name of the server there.

To run Postgres next to the app, add it to `compose.override.yaml`. Its address is then `postgres://postgres:<password>@postgres:5432/notes`:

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

Write `POSTGRES_PASSWORD` into `.env` as well. Pictures and the secret stay in the data folder, so a backup needs both:

```sh
docker compose exec postgres pg_dump -U postgres notes > ../notes.sql
```

### Pictures in a bucket

```sh
S3_BUCKET_URL=https://s3.eu-central-1.amazonaws.com/my-notes
S3_REGION=eu-central-1
S3_ACCESS_KEY_ID=…
S3_SECRET_ACCESS_KEY=…
```

This works with S3 and services that speak the same language. The bucket stays private: the app reads each picture and checks who may see it. Pictures that are already in `files` do not move. Copy them into the bucket under the same names.

## Your own login

The app comes with accounts of its own: email and password, made with [Better Auth](https://better-auth.com). There are two ways to change that.

### Use the login you have

One function decides who somebody is: `userOf` in `lib/login.ts`. It gets the headers of a request and returns the person or `null`. Everything else asks this function, so you can replace the whole file. Here another app of yours says whose cookie it is:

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

`id` must stay the same for a person forever, because pages belong to it. The browser has to send the cookie of your other app here too: for `notes.example.com`, that app sets it for `.example.com`.

Then take out the old login:

1. Delete `app/sign-in`, `app/sign-up`, `app/api/auth`, `components/sign-form.tsx`, `lib/account.ts`, `lib/guard.ts`, `lib/login-dialect.ts`, the folder `scripts` and the line of the `Dockerfile` that copies it.
2. In `app/page.tsx` and `app/pages/[key]/page.tsx`, write the address of your sign-in page instead of `/sign-in`.
3. In `components/space.tsx`, delete the `useEffect` that asks for `/api/auth/get-session`.
4. In `components/account.tsx`, delete “Change password” and send “Sign out” to your own address. Leave `await saveDocuments()` before it, so that the last words are saved.
5. Run `npm uninstall better-auth @better-auth/kysely-adapter`, then `npm run typecheck`. It names what is left.

`SIGN_UP`, `APP_SECRET` and `TRUSTED_PROXIES` do nothing after that. Limiting how often somebody may guess a password is up to your login.

### Add another way to sign in

Any service that speaks OpenID Connect can stand next to the password, for example the accounts of your company. Set `APP_URL`, also on your computer, and register this address at the service: `https://notes.example.com/api/auth/callback/company`.

Add the service to what `options()` in `lib/login.ts` returns:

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

Open its two addresses in `lib/guard.ts`. Everything that is not in this list is refused:

```ts
const open: Record<string, readonly string[]> = {
  GET: ['get-session', 'callback/company'],
  POST: ['sign-in/social', 'sign-in/email', 'sign-up/email', 'sign-out', 'change-password'],
};
```

And add a button to `components/sign-form.tsx`:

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
  Continue with your company account
</Button>
```

Somebody who already has a password here cannot sign in this way with the same email address. That keeps others from taking over an account, so add the service before people sign up.

### Somebody forgot their password

This app does not send mail. On the server, run:

```sh
docker compose exec notes node scripts/password.mjs maya@example.com
```

Without Docker, it is `npm run password -- maya@example.com`. It asks for the new password and signs the account out everywhere.

## Name, colors and language

- **Name:** `app` in `lib/words.ts`, once for each language.
- **Icon:** put a file named `icon.png` into the folder `app`.
- **Colors:** at the end of `app/globals.css`. Every [HeroUI theme variable](https://heroui.com/docs/react/getting-started/theming) works.
- **Languages:** the app speaks ten and starts with the one of the browser. To leave one out, delete its line in `languages` in `lib/words.ts` and its name in `words` below.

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

## Who can see what

- Every account has only its own pages. The pages, pictures and versions of others do not exist for it.
- A page is public only after you switch it on under “Share”. Whoever has the link can read it without an account, but does not get comments, suggestions, versions or authors.
- Pages inside a public page do not become public with it. If one is not public, not even its title is sent.
- Switch it off or move it to the trash, and the link and its pictures stop working at once. Switched on again, it has the same link.

## Good to know when you use it

- **Offline**, the open page can still be written. The text stays in the browser and is saved when the connection is back. Opening, making, moving and deleting pages needs the connection.
- **On two devices at once**, nobody's text is lost, but it is not live editing: the first save wins, and the other text becomes a copy you can compare and choose. Changing the name of a page while it is open somewhere else also makes such a copy.
- **The trash** takes the pages inside a page along and gives them back with it. A page in the trash can only be read. What you delete there is gone for good.
- **On a phone**, swipe to the right from the left edge for the list of pages, and hold the name of a page to move it.

## Leave out what you do not need

| What | How |
| --- | --- |
| New accounts | `SIGN_UP=closed` |
| Public pages | Delete `publicAddress` in `components/space.tsx` and the folder `app/p`. |
| Import from Notion | Delete `importPages` in `components/space.tsx`. |
| Templates | Add `templates={false}` to `DocumentPage` in `components/space.tsx`. |

## Where things are

| File | What is in it |
| --- | --- |
| `components/space.tsx` | The sidebar and the open page. |
| `components/sign-form.tsx`, `components/account.tsx` | Signing in, signing up and the account menu. |
| `app/p/[address]/page.tsx` | Public pages, which do not load the editor. |
| `app/api` | The addresses for pages, documents, pictures and accounts. |
| `lib/login.ts`, `lib/guard.ts` | Accounts, and the limit on sign-ins. |
| `lib/notes.ts`, `lib/files.ts` | Where pages and pictures are stored, and who can open them. |
| `lib/words.ts` | The words of the interface. Add a language here. |
| `app/globals.css` | Colors and theme. |

The open source software in this app and its licenses are in `LICENSES.md`.

## Update the editor

```sh
npx heroui-editor-pro@latest update
```

Run it in this folder. It replaces the packages in `vendor` and leaves your code alone. New versions of this app do not change yours.
