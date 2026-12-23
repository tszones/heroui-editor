import type { Locale } from '../i18n/config.ts';

/** What `bun run pro-manual` notes down about the archive buyers download. */
export type ManualRelease = {
  version: string;
  /** SHA-256 of the archive the texts were taken from. */
  archive: string;
  /** SHA-256 of each copied text. */
  texts: Record<string, string>;
  /** Hand-written code. Fonts and other data are left out. */
  code: Record<string, { files: number; lines: number }>;
};

type Copy = {
  title: string;
  /** `{files}` and `{lines}` are the sums of `src`. */
  intro: string;
  head: [string, string];
  lines: string;
  folders: Record<string, string>;
  outro: string;
};

const copy: Record<Locale, Copy> = {
  en: {
    title: 'What is in the download',
    intro:
      'The archive of version {version} has the source, the built package, an example app and the notes app that `create` makes in `starter/`. `src` is {files} files with {lines} lines of TypeScript and CSS, not counting fonts:',
    head: ['Folder', 'What is in it'],
    lines: '{text} ({count} lines)',
    folders: {
      src: 'What the package exports, and its stylesheet',
      'src/page': 'The page: cover, icon, title, bars, outline and menus',
      'src/workspace':
        'The sidebar: page tree, favorites, recent pages, search and trash',
      'src/templates': 'Twelve page templates, your own and saved ones',
      'src/export': 'Word, PDF and Markdown files',
      'src/database': 'Databases: table, board, calendar and CSV',
      'src/blocks': 'Ten ready-made blocks, such as steps, charts and audio',
      'src/import': 'Import from Notion',
      'src/storage':
        'Saving in the browser and on your server, drafts and versions',
      'src/history': 'Version history and marked changes',
      'src/review': 'Comments and suggestions beside the text',
      'src/i18n': 'The wording in ten languages',
      'src/document': 'The format of a saved page',
      'src/share': 'Share button, links and the page for readers',
      'src/library': 'The menu with several pages, as a tree',
      demo: 'The example app: sample documents, five themes, ten languages',
      tests: 'Unit, browser and installation tests',
    },
    outro:
      'It also has the README of the editor and of the app in English and Chinese, the license, a changelog, the tested versions and the notices of the open-source packages it uses.',
  },
  'zh-CN': {
    title: '下载里有什么',
    intro:
      '{version} 版的归档里有源码、打好的安装包、一个示例应用，还有 `create` 在 `starter/` 里生成的笔记应用。`src` 一共 {files} 个文件、{lines} 行 TypeScript 和 CSS，字体不算在内：',
    head: ['文件夹', '里面是什么'],
    lines: '{text}（{count} 行）',
    folders: {
      src: '安装包对外的内容，和它的样式',
      'src/page': '页面本身：封面、图标、标题、顶栏、目录和菜单',
      'src/workspace': '左栏：页面树、收藏、最近打开、搜索和废纸篓',
      'src/templates': '十二个页面模板、自己的模板和存下来的模板',
      'src/export': '写 Word、PDF 和 Markdown 文件',
      'src/database': '数据库：表格、看板、日历和 CSV',
      'src/blocks': '十种现成的块，比如步骤、图表和音频',
      'src/import': '从 Notion 导入',
      'src/storage': '存到浏览器和你的服务器、草稿、版本',
      'src/history': '历史版本和标出来的改动',
      'src/review': '正文旁边的评论和改稿建议',
      'src/i18n': '十种语言的文案',
      'src/document': '保存下来的页面是什么格式',
      'src/share': '分享按钮、链接和给读者看的页面',
      'src/library': '管理多个页面的菜单，按层级显示',
      demo: '示例应用：示例文档、5 套主题、十种语言',
      tests: '单元测试、浏览器测试和安装测试',
    },
    outro:
      '另外还有编辑器和应用各自的中英文说明、许可、更新日志、测试过的版本，以及用到的开源软件的声明。',
  },
};

const count = (value: number) => value.toLocaleString('en-US');

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, name: string) => values[name]);

export function filesTable(release: ManualRelease, locale: Locale): string {
  const { title, intro, head, lines, folders, outro } = copy[locale];
  const source = Object.entries(release.code)
    .filter(([folder]) => folder.split('/')[0] === 'src')
    .map(([, numbers]) => numbers);
  const rows = Object.entries(release.code).map(([folder, numbers]) => {
    const text = folders[folder];
    if (!text) throw new Error(`Say what the paid folder ${folder} is for`);
    return `| \`${folder}\` | ${fill(lines, { text, count: count(numbers.lines) })} |`;
  });
  return [
    `## ${title} \\{#files}`,
    fill(intro, {
      version: release.version,
      files: count(source.reduce((sum, { files }) => sum + files, 0)),
      lines: count(source.reduce((sum, item) => sum + item.lines, 0)),
    }),
    [`| ${head.join(' | ')} |`, '| --- | --- |', ...rows].join('\n'),
    outro,
  ].join('\n\n');
}
