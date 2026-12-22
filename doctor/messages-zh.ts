import type { ProblemTexts } from './problem.ts';

export const zh: ProblemTexts = {
  'not-installed': {
    title: '这个 package.json 里没有 heroui-editor',
    why: '编辑器要装在使用它的应用里。',
    fix: '运行：{command}',
  },
  'wrong-place': {
    title: 'heroui-editor 装错了文件夹',
    why: '它写在仓库最上层的 package.json 里，但用它的是 {app}。',
    fix: '运行：{command}',
  },
  'not-downloaded': {
    title: '依赖还没有安装',
    why: 'package.json 里写了 heroui-editor，但 node_modules 里没有。',
    fix: '运行：{command}',
  },
  'empty-package': {
    title: '装到的 heroui-editor {found} 是空的占位包',
    why: '里面没有代码，构建时会提示找不到模块 heroui-editor。最新版发布不满一天、命令又没写版本号时，pnpm 11 以上会装到它。',
    fix: '运行：{command}',
  },
  'editor-version': {
    title: 'heroui-editor {found} 在这类项目里启动不了',
    why: '新版本已经修好。',
    fix: '运行：{command}',
  },
  'react-version': {
    title: 'React {found} 太旧',
    why: '编辑器和 HeroUI v3 需要 React {needed} 或更新的版本。',
    fix: '把 react 和 react-dom 升级到 19。',
  },
  'react-dom-version': {
    title: 'react 和 react-dom 的版本不一样',
    why: 'react 是 {react}，react-dom 是 {dom}。两者不同时 React 会直接报错。',
    fix: '运行：{command}',
  },
  'heroui-missing': {
    title: '没有安装 {name}',
    why: '编辑器用的是你应用里的 HeroUI，自己不带。',
    fix: '运行：{command}',
  },
  'heroui-version': {
    title: '{name} {found} 不合适',
    why: '编辑器需要 HeroUI v3，{needed} 或更新的版本。HeroUI v2 的组件不一样。',
    fix: '把 @heroui/react 和 @heroui/styles 升级到 3。还在用 v2 的应用，先按 https://heroui.com/docs/react/migration 迁移。',
  },
  'tailwind-missing': {
    title: '没有安装 Tailwind CSS',
    why: '没有它，编辑器只是一列光秃秃的图标。',
    fix: '运行：{command}',
  },
  'tailwind-version': {
    title: 'Tailwind CSS {found} 太旧',
    why: '编辑器和 HeroUI v3 需要 Tailwind CSS {needed} 或更新的版本。',
    fix: '按 https://tailwindcss.com/docs/upgrade-guide 升级，里面有现成的命令。',
  },
  'tailwind-not-running': {
    title: '装了 Tailwind CSS，但构建时没有用上',
    why: '构建没有用到 {plugin}，编辑器只会是一列光秃秃的图标。',
    fix: '运行：{command}\n再把它加进 {config}。',
  },
  'duplicate-react': {
    title: '项目里有两份 React',
    why: '你的应用用 {own}（{ownPath}），编辑器用 {theirs}（{theirPath}）。React 有两份时 Hook 会出错。',
    fix: '全部用同一个版本：{command}',
  },
  'duplicate-lexical': {
    title: '项目里有两份 Lexical',
    why: '你的应用用 {own}，编辑器用 {theirs}。用其中一份写的插件和节点，在另一份里不能用。',
    fix: '给这个编辑器写的代码，从 heroui-editor/runtime 导入，不要从 lexical 导入。如果没有别的东西需要 {own}，也可以运行：{command}',
  },
  'styles-missing': {
    title: '样式文件少了导入',
    why: '少了它，编辑器没有布局或者没有颜色。',
    fix: '加上下面的内容，顺序是 tailwindcss、@heroui/styles、heroui-editor：\n{lines}',
  },
  'styles-order': {
    title: '样式导入的顺序不对',
    why: '编辑器现在看起来没问题。HeroUI Pro 这类主题和它在同样的层里，后导入的会盖过先导入的。',
    fix: '按这个顺序排：\n{lines}',
  },
  'styles-not-loaded': {
    title: '没有页面加载这个样式文件',
    why: '它导入了编辑器的样式，但没有地方导入 {path}。',
    fix: '在应用的入口导入它，比如根布局或 main.tsx。',
  },
  'styles-in-script': {
    title: '编辑器的样式是在脚本里导入的',
    why: 'Tailwind CSS 在那里看不到它，大部分外观会丢失。',
    fix: '删掉这行导入，把下面几行放进主样式文件：\n{lines}',
  },
  'styles-prefix': {
    title: 'Tailwind CSS 开了 {option}',
    why: 'HeroUI 和编辑器的类名没有前缀，一个都对不上。',
    fix: '从导入里去掉 {option}。',
  },
  'colors-overridden': {
    title: '只有一部分颜色会变深',
    why: '{names} 跟着电脑的设置变，HeroUI 的其他颜色要等 <html> 上有 class="dark" 才变，所以深色电脑上菜单可能是浅底浅字。',
    fix: '从 prefers-color-scheme 里删掉这几项。想要深色页面，在 <html> 上加 class="dark"。',
  },
  'colors-shared-names': {
    title: '有两个颜色变量在 HeroUI 里是别的意思',
    why: '{names}：shadcn/ui 用它们做浅色背景，HeroUI 用 --accent 做主色、用 --muted 做灰色文字，所以图标和文字会看不见。',
    fix: '在这里、@theme 和类名里，给你自己的颜色换个名字，HeroUI 就会用回自己的颜色。',
  },
  'page-rules': {
    title: '写给整个页面的样式也改到了编辑器',
    why: '它们不在任何层里，会盖过 HeroUI 和 Tailwind CSS：{rules}。',
    fix: '放进 @layer base { … }。居中放进去也还会影响编辑器，所以把 text-align 移到你自己的类名里。',
  },
  'starter-styles': {
    title: '样式文件里还留着模板自带的演示样式',
    why: '它们会让文字居中，还会改掉编辑器里的标题、按钮和颜色。',
    fix: '这个文件只留下导入：\n{lines}',
  },
  'component-too-new': {
    title: '有个组件用到了 heroui-editor {found} 里没有的部分',
    why: '缺少：{names}。',
    fix: '运行：{command}\n如果已经是最新版本，就重新复制一次这个组件。',
  },
  'astro-direct-import': {
    title: '.astro 页面直接导入了编辑器',
    why: 'Astro 的开发服务器这样加载不了它，能看到但不能输入。',
    fix: '在自己的 .tsx 文件里导入编辑器，再在这里用那个组件。',
  },
  'astro-client': {
    title: '<{name}> 没有写 client 指令',
    why: 'Astro 只会输出它的 HTML，不能输入。',
    fix: '写成 <{name} client:load />。',
  },
  'astro-head': {
    title: '页面没有 <head>',
    why: '这时 Astro 不会加上样式。',
    fix: '给页面加上 <html>、<head> 和 <body>，或者用带有它们的布局。',
  },
};
