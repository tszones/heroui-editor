# Contributing

## Questions, bugs and ideas

[Open an issue](https://github.com/tszones/heroui-editor/issues/new/choose). For a bug, the
version, the browser and a link that shows it are the most help. Report security problems
[privately](SECURITY.md).

## How this repository works

The editor is developed in another repository together with its website. This one is a copy
of everything open source in it: the package, the documentation, the examples and the tests.
Every update arrives as one commit that replaces the files here.

A pull request can therefore not be merged with the button, because the next update would
remove it again. Open one all the same:

1. A maintainer reviews it here.
2. If it goes in, a maintainer applies it to the other repository.
3. It comes back with the next update, and the pull request is closed with a link to it.

Your commits do not show up in the history here; the pull request stays as the record of
your work. For anything larger than a fix, open an issue first, so that you do not
write something that cannot go in.

## Run it

You need [Bun](https://bun.sh).

```bash
bun install
bun run dev          # the website with every example, on http://localhost:5273
```

Before you open a pull request:

```bash
bun run typecheck
bun run test
```

| Folder | What is in it |
| --- | --- |
| `src` | The `heroui-editor` package |
| `site/docs` | The documentation, in English and in `zh-CN` |
| `site/registry` | Toolbars, menus and block styles that people copy into their app |
| `examples` | Small apps for Next.js, Vite and Astro |
| `tests` | Unit tests, and browser tests in `tests/e2e` |

Add a line to [CHANGELOG.md](CHANGELOG.md) for a change that people will notice. Say what
is different for them, not what you changed in the code.
