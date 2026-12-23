import { zhCN as editorMessages } from 'heroui-editor/locales/zh-CN';
import { registerLocale } from '../site/i18n/locale-data.ts';
import { zhCN as messages } from '../site/i18n/messages/zh-CN/index.ts';

// Unit tests render both locales synchronously. The browser entry loads the
// Chinese catalog with a dynamic import instead, so this only fills the same
// registry up front for tests.
registerLocale('zh-CN', { messages, editorMessages });
