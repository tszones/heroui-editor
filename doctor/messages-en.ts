import type { ProblemTexts } from './problem.ts';

export const en: ProblemTexts = {
  'not-installed': {
    title: 'heroui-editor is not in this package.json',
    why: 'The app has to install the editor itself.',
    fix: 'Run: {command}',
  },
  'wrong-place': {
    title: 'heroui-editor is installed in the wrong folder',
    why: 'It is in the package.json at the top of the repository, but {app} uses it.',
    fix: 'Run: {command}',
  },
  'not-downloaded': {
    title: 'The packages are not installed yet',
    why: 'package.json lists heroui-editor, but node_modules does not have it.',
    fix: 'Run: {command}',
  },
  'empty-package': {
    title: 'heroui-editor {found} is an empty placeholder',
    why: 'It has no code, so the build cannot find the module heroui-editor. pnpm 11 and later install it when the newest version is less than a day old and the command does not name a version.',
    fix: 'Run: {command}',
  },
  'editor-version': {
    title: 'heroui-editor {found} does not start in this kind of project',
    why: 'A newer version fixes this.',
    fix: 'Run: {command}',
  },
  'react-version': {
    title: 'React {found} is too old',
    why: 'The editor and HeroUI v3 need React {needed} or later.',
    fix: 'Update react and react-dom to version 19.',
  },
  'react-dom-version': {
    title: 'react and react-dom have different versions',
    why: 'react is {react} and react-dom is {dom}. React stops with an error when they differ.',
    fix: 'Run: {command}',
  },
  'heroui-missing': {
    title: '{name} is not installed',
    why: 'The editor uses the HeroUI of your app and does not bring its own.',
    fix: 'Run: {command}',
  },
  'heroui-version': {
    title: '{name} {found} does not fit',
    why: 'The editor needs HeroUI v3, {needed} or later. HeroUI v2 has other components.',
    fix: 'Update @heroui/react and @heroui/styles to version 3. For an app on v2, follow https://heroui.com/docs/react/migration first.',
  },
  'tailwind-missing': {
    title: 'Tailwind CSS is not installed',
    why: 'Without it the editor is a column of plain icons.',
    fix: 'Run: {command}',
  },
  'tailwind-version': {
    title: 'Tailwind CSS {found} is too old',
    why: 'The editor and HeroUI v3 need Tailwind CSS {needed} or later.',
    fix: 'Follow https://tailwindcss.com/docs/upgrade-guide, which has a command for this.',
  },
  'tailwind-not-running': {
    title: 'Tailwind CSS is installed, but nothing runs it',
    why: 'The build does not use {plugin}, so the editor is a column of plain icons.',
    fix: 'Run: {command}\nThen add it to {config}.',
  },
  'duplicate-react': {
    title: 'The project has two copies of React',
    why: 'Your app uses {own} ({ownPath}), the editor uses {theirs} ({theirPath}). Hooks fail when React is there twice.',
    fix: 'Use one version everywhere: {command}',
  },
  'duplicate-lexical': {
    title: 'The project has two copies of Lexical',
    why: 'Your app uses {own}, the editor uses {theirs}. Plugins and nodes made with one do not work in the other.',
    fix: 'In code for this editor, import from heroui-editor/runtime instead of lexical. If nothing else needs {own}, you can also run: {command}',
  },
  'styles-missing': {
    title: 'The stylesheet lacks an import',
    why: 'Without it the editor has no layout or no colors.',
    fix: 'Add what is missing. The order is tailwindcss, @heroui/styles, heroui-editor:\n{lines}',
  },
  'styles-order': {
    title: 'The style imports are in the wrong order',
    why: 'The editor looks right for now. Themes such as HeroUI Pro share its layers, where the later import wins.',
    fix: 'Put them in this order:\n{lines}',
  },
  'styles-not-loaded': {
    title: 'No page loads this stylesheet',
    why: 'It imports the editor styles, but nothing imports {path}.',
    fix: 'Import it in the entry of your app, such as the root layout or main.tsx.',
  },
  'styles-in-script': {
    title: 'The editor styles are imported in a script',
    why: 'Tailwind CSS does not see them there, so most of the look is missing.',
    fix: 'Remove this import. Put these lines in your main stylesheet:\n{lines}',
  },
  'styles-prefix': {
    title: 'Tailwind CSS runs with {option}',
    why: 'HeroUI and the editor use class names without a prefix, so none of them match.',
    fix: 'Remove {option} from the import.',
  },
  'colors-overridden': {
    title: 'Only some of the colors turn dark',
    why: '{names} follow the setting of the computer. The other HeroUI colors wait for class="dark" on <html>, so dark computers can show light text on light menus.',
    fix: 'Remove these settings from the prefers-color-scheme block. For a dark page, put class="dark" on <html>.',
  },
  'colors-shared-names': {
    title: 'Two color names mean something else in HeroUI',
    why: '{names}: shadcn/ui uses them for pale backgrounds. HeroUI uses --accent for the main color and --muted for gray text, so icons and labels vanish.',
    fix: 'Give your own colors other names here, in @theme and in your class names. Then HeroUI brings its own.',
  },
  'page-rules': {
    title: 'Rules for the whole page also change the editor',
    why: 'These win over HeroUI and Tailwind CSS because they are in no layer: {rules}.',
    fix: 'Put them inside @layer base { … }. Centered text still reaches the editor from there, so move text-align to a class of your own.',
  },
  'starter-styles': {
    title: 'The stylesheet still has the demo styles of the starter',
    why: 'They center text and change headings, buttons and colors in the editor too.',
    fix: 'Keep only the imports in this file:\n{lines}',
  },
  'component-too-new': {
    title: 'A component needs parts that heroui-editor {found} does not have',
    why: 'Missing: {names}.',
    fix: 'Run: {command}\nIf that is already the newest version, copy the component again.',
  },
  'astro-direct-import': {
    title: 'An .astro page imports the editor directly',
    why: 'The Astro dev server cannot load it that way, so it shows but takes no typing.',
    fix: 'Import the editor in a .tsx file of your own and use that component here.',
  },
  'astro-client': {
    title: '<{name}> has no client directive',
    why: 'Astro then only sends its HTML, so it takes no typing.',
    fix: 'Write <{name} client:load />.',
  },
  'astro-head': {
    title: 'The page has no <head>',
    why: 'Astro then leaves the styles out.',
    fix: 'Add <html>, <head> and <body> to the page, or use a layout that has them.',
  },
};
