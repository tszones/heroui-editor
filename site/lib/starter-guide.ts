import type { Locale } from '../i18n/config.ts';
import type { Section } from './doc-search.ts';

// The installation route renders this guide instead of the package MDX.
// Keep the search data independent of the downloadable source bundle.
export function starterGuide(locale: Locale) {
  const zh = locale === 'zh-CN';
  return {
    title: zh ? '安装 shadcn/ui 起步工程' : 'Install the shadcn/ui starter',
    description: zh
      ? '下载独立的 shadcn/ui 起步工程，使用 React 19 和 Vite。'
      : 'Download the standalone shadcn/ui starter for React 19 and Vite.',
    scope: zh
      ? '它使用 Lexical、可编辑的 shadcn/ui 按钮源码、Radix Slot 和 React Aria，支持加粗、斜体、斜杠菜单、代码块和撤销。这是固定的起步示例，不包含当前草稿、Playground 配置、官网完整编辑器或商业扩展。'
      : 'It uses Lexical, editable shadcn/ui button source, Radix Slot and React Aria for bold, italic, slash commands, code blocks and undo. This fixed example excludes your draft, Playground settings, the full site editor and commercial extensions.',
    add: { id: 'add-the-editor', title: zh ? '把编辑器加进应用' : 'Add the editor' },
    setup: zh
      ? '解压后，在 my-editor 目录中运行以下命令。请使用 Bun 1.5 和 Node.js 22.12 或更高版本。'
      : 'Unzip and run these commands in my-editor with Bun 1.5 and Node.js 22.12 or later.',
    install: 'bun install',
    dev: 'bun run dev',
    customize: zh
      ? '在新行输入 /，用方向键选中 Code 后按回车。修改 src/button.tsx 和 src/index.css 即可调整控件外观。'
      : 'On a new line, type / and choose Code with the arrow keys and Enter. Edit src/button.tsx and src/index.css to customize the controls.',
    fix: { id: 'fix-setup', title: zh ? '排查安装问题' : 'Fix setup' },
    troubleshoot: zh
      ? '请保留下载包中的依赖版本。先在新目录验证构建，再把文件移入自己的工程。已有 HeroUI 应用请保留原稿和节点定义，确认自定义节点兼容后再迁移。'
      : 'Keep the supplied package versions. Build in a new folder before moving files into your app. For an existing HeroUI app, keep the original draft and node definitions until you verify custom node compatibility.',
    build: 'bun run build',
  };
}

export function starterSections(guide: ReturnType<typeof starterGuide>): Section[] {
  return [
    {
      ...guide.add,
      aliases: ['getting started 入门 起步源码 Bun 1.5 Node.js 22.12 Radix Slot src/button.tsx', guide.install, guide.dev].join(' '),
      text: [guide.description, guide.scope, guide.setup, guide.install, guide.dev, guide.customize].join(' '),
    },
    { ...guide.fix, aliases: guide.build, text: guide.troubleshoot },
  ];
}
