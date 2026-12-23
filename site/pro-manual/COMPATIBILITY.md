# Compatibility

| Area | Version |
| --- | --- |
| React and React DOM | 19 |
| HeroUI | 3.0.2 or newer 3.x |
| Tailwind CSS | 4 |
| `heroui-editor` | 0.10.0, installed with the package |
| Lexical | 0.54.0, installed with the package |
| TypeScript | 5.7 or newer, `moduleResolution` set to `bundler` |
| Browsers | Current Chrome, Edge, Safari and Firefox |
| The app from `create` | Node.js 22.13 or newer, or Docker |

Your app must contain one copy of React, HeroUI, Lexical and `heroui-editor`. If a page stays blank and the console mentions a node class or a missing context, look for a second copy with `npm ls lexical heroui-editor`.

Documents kept in the browser use IndexedDB. Clearing site data deletes them, and private windows may refuse them. Use your own `repository` for anything people must not lose.
