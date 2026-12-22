/** Languages the editor ships, by the name their readers use. */
export const editorLanguageNames = {
  en: 'English',
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  ja: '日本語',
  ko: '한국어',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  'pt-BR': 'Português (Brasil)',
  ar: 'العربية',
};

export type EditorLanguageId = keyof typeof editorLanguageNames;

export const editorLanguageIds = Object.keys(
  editorLanguageNames
) as EditorLanguageId[];
