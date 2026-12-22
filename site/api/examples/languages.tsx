import { Editor, type EditorLanguage, useMessageFormat } from 'heroui-editor';
import { ar } from 'heroui-editor/locales/ar';
import { de } from 'heroui-editor/locales/de';
import { es } from 'heroui-editor/locales/es';
import { fr } from 'heroui-editor/locales/fr';
import { ja } from 'heroui-editor/locales/ja';
import { ko } from 'heroui-editor/locales/ko';
import { ptBR } from 'heroui-editor/locales/pt-BR';
import { zhCN } from 'heroui-editor/locales/zh-CN';
import { zhTW } from 'heroui-editor/locales/zh-TW';

// #region zhCN
export const chineseEditor = <Editor messages={zhCN} />;
// #endregion

// #region zhTW
export const taiwaneseEditor = <Editor messages={zhTW} />;
// #endregion

// #region ja
export const japaneseEditor = <Editor messages={ja} />;
// #endregion

// #region ko
export const koreanEditor = <Editor messages={ko} />;
// #endregion

// #region es
export const spanishEditor = <Editor messages={es} />;
// #endregion

// #region fr
export const frenchEditor = <Editor messages={fr} />;
// #endregion

// #region de
export const germanEditor = <Editor messages={de} />;
// #endregion

// #region ptBR
export const brazilianEditor = <Editor messages={ptBR} />;
// #endregion

// #region ar
export const arabicEditor = <Editor messages={ar} />;
// #endregion

// #region EditorLanguage
/** Leave out the first line and TypeScript lists every label to translate. */
export const singapore: EditorLanguage = {
  ...zhCN,
  locale: 'zh-SG',
  link: { ...zhCN.link, apply: '应用' },
};
// #endregion

// #region useMessageFormat
export function ReplyCount({ count }: { count: number }) {
  const format = useMessageFormat();
  return format('{count, plural, one {# reply} other {# replies}}', { count });
}
// #endregion
