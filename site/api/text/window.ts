export const en: Record<string, string> = {
  FullscreenState: 'Whether the editor fills the window.',
  'FullscreenState.isFullscreen': 'True while it fills the window.',
  'FullscreenState.toggle': 'Switches between the two.',
  HeadingLevel: 'A heading level, as in `h1` to `h6`.',
  HeadingLinkOptions: 'Settings for `headingLinks`.',
};

export const zh: Record<string, string> = {
  preloadEditor:
    '提前下载编辑器里原本用到时才下载的部分，给断网也要能用的应用。每一部分都到了或失败了才完成。公式和图表仍在第一次用到时下载。',
  useFullscreen:
    '编辑器是不是铺满了窗口，以及切换的函数。`Editor` 没写 `fullscreen` 时是 `null`。',
  FullscreenState: '编辑器是不是铺满了窗口。',
  'FullscreenState.isFullscreen': '铺满窗口时为 true。',
  'FullscreenState.toggle': '来回切换。',
  FullscreenButton: '让编辑器铺满窗口，再点一次回到原处。',
  HeadingLevel: '标题级别，对应 `h1` 到 `h6`。',
  HeadingLinkOptions: '`headingLinks` 的设置。',
  'HeadingLinkOptions.idPrefix':
    '加在每个 id 前面，一页显示多篇文档时用。`DocumentReader` 也写同样的 `idPrefix`，复制的链接在那边也能打开。',
  'HeadingLinkOptions.url': '复制哪个网址。不写就是当前页面加 `#` 和 id。',
  'Editor.fullscreen':
    '工具栏多一个按钮，也可以按 Alt+Shift+F，让编辑器铺满窗口。按 Esc 回到原处。',
  'Editor.headingLevels':
    '菜单、快捷键和输入 `#` 时能用哪几级标题。文档里已有的其他级别不变。',
  'Editor.headingLinks':
    '给每个标题一个 id，和 `DocumentReader` 里的一样，标题旁有按钮复制这一节的链接。打开带 id 的网址会直接到那一节。',
};

export const defaults: Record<string, string> = {
  'HeadingLinkOptions.idPrefix': "''",
  'HeadingLinkOptions.url': '',
};
