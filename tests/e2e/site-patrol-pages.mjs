/** What the patrol visits, and which pages must hold a working editor. */
export const PAGES = [
  // The home page has one editor, the headline itself, without a slash menu.
  { path: '/', editor: true, headline: true },
  { path: '/components', editor: true },
  { path: '/templates' },
  { path: '/pro' },
  { path: '/themes', editor: true },
  { path: '/playground', editor: true },
  { path: '/docs/introduction', editor: true },
  { path: '/docs/installation' },
  { path: '/examples/basic-editor', editor: true },
  { path: '/docs/connect-your-ai', suggestions: true },
  { path: '/blocks' },
  { path: '/pricing' },
  { path: '/login', field: 'input[type="email"]' },
  // Signed-out visitors are sent to the sign-in form.
  { path: '/purchases', field: 'input[type="email"]' },
];

export const PATROL_LOCALES = [
  { id: 'en', prefix: '', bold: 'Bold', bar: 'Selection formatting' },
  { id: 'zh-CN', prefix: '/zh-CN', bold: '加粗', bar: '选中文本格式' },
];

export const PATROL_SIZES = [
  { id: 'desktop', width: 1440, height: 900, touch: false },
  { id: 'mobile', width: 390, height: 844, touch: true },
];

export function localizedPath(locale, path) {
  return path === '/' ? locale.prefix || '/' : locale.prefix + path;
}

export function isLocal(origin) {
  return ['localhost', '127.0.0.1'].includes(new URL(origin).hostname);
}
