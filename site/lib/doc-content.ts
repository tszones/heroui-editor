import type { MDXContent } from 'mdx/types';
import AiDiff from '../docs/ai-diff.mdx';
import AiTools from '../docs/ai-tools.mdx';
import Blocks from '../docs/blocks.mdx';
import Commands from '../docs/commands.mdx';
import Comments from '../docs/comments.mdx';
import Compare from '../docs/compare.mdx';
import ContentState from '../docs/content-state.mdx';
import Editor from '../docs/editor.mdx';
import Extensions from '../docs/extensions.mdx';
import FloatingToolbar from '../docs/floating-toolbar.mdx';
import Installation from '../docs/installation.mdx';
import Introduction from '../docs/introduction.mdx';
import KeyboardShortcuts from '../docs/keyboard-shortcuts.mdx';
import Markdown from '../docs/markdown.mdx';
import MigrateQuill from '../docs/migrate-quill.mdx';
import QuickStart from '../docs/quick-start.mdx';
import Reader from '../docs/reader.mdx';
import Roadmap from '../docs/roadmap.mdx';
import SlashMenu from '../docs/slash-menu.mdx';
import SourceRegistry from '../docs/source-registry.mdx';
import StatusBar from '../docs/status-bar.mdx';
import Theming from '../docs/theming.mdx';
import Toolbar from '../docs/toolbar.mdx';
import Uploads from '../docs/uploads.mdx';
import ZhAiDiff from '../docs/zh-CN/ai-diff.mdx';
import ZhAiTools from '../docs/zh-CN/ai-tools.mdx';
import ZhBlocks from '../docs/zh-CN/blocks.mdx';
import ZhCommands from '../docs/zh-CN/commands.mdx';
import ZhComments from '../docs/zh-CN/comments.mdx';
import ZhCompare from '../docs/zh-CN/compare.mdx';
import ZhContentState from '../docs/zh-CN/content-state.mdx';
import ZhEditor from '../docs/zh-CN/editor.mdx';
import ZhExtensions from '../docs/zh-CN/extensions.mdx';
import ZhFloatingToolbar from '../docs/zh-CN/floating-toolbar.mdx';
import ZhInstallation from '../docs/zh-CN/installation.mdx';
import ZhIntroduction from '../docs/zh-CN/introduction.mdx';
import ZhKeyboardShortcuts from '../docs/zh-CN/keyboard-shortcuts.mdx';
import ZhMarkdown from '../docs/zh-CN/markdown.mdx';
import ZhMigrateQuill from '../docs/zh-CN/migrate-quill.mdx';
import ZhQuickStart from '../docs/zh-CN/quick-start.mdx';
import ZhReader from '../docs/zh-CN/reader.mdx';
import ZhRoadmap from '../docs/zh-CN/roadmap.mdx';
import ZhSlashMenu from '../docs/zh-CN/slash-menu.mdx';
import ZhSourceRegistry from '../docs/zh-CN/source-registry.mdx';
import ZhStatusBar from '../docs/zh-CN/status-bar.mdx';
import ZhTheming from '../docs/zh-CN/theming.mdx';
import ZhToolbar from '../docs/zh-CN/toolbar.mdx';
import ZhUploads from '../docs/zh-CN/uploads.mdx';
import type { Locale } from '../i18n/config.ts';
import type { DocSlug } from './doc-icons.ts';

const enContent: Record<DocSlug, MDXContent> = {
  introduction: Introduction,
  compare: Compare,
  installation: Installation,
  'quick-start': QuickStart,
  'source-registry': SourceRegistry,
  'ai-tools': AiTools,
  blocks: Blocks,
  'content-state': ContentState,
  reader: Reader,
  'migrate-quill': MigrateQuill,
  uploads: Uploads,
  markdown: Markdown,
  theming: Theming,
  extensions: Extensions,
  editor: Editor,
  toolbar: Toolbar,
  'slash-menu': SlashMenu,
  'floating-toolbar': FloatingToolbar,
  'status-bar': StatusBar,
  'ai-diff': AiDiff,
  comments: Comments,
  commands: Commands,
  'keyboard-shortcuts': KeyboardShortcuts,
  roadmap: Roadmap,
};

const zhContent: Record<DocSlug, MDXContent> = {
  introduction: ZhIntroduction,
  compare: ZhCompare,
  installation: ZhInstallation,
  'quick-start': ZhQuickStart,
  'source-registry': ZhSourceRegistry,
  'ai-tools': ZhAiTools,
  blocks: ZhBlocks,
  'content-state': ZhContentState,
  reader: ZhReader,
  'migrate-quill': ZhMigrateQuill,
  uploads: ZhUploads,
  markdown: ZhMarkdown,
  theming: ZhTheming,
  extensions: ZhExtensions,
  editor: ZhEditor,
  toolbar: ZhToolbar,
  'slash-menu': ZhSlashMenu,
  'floating-toolbar': ZhFloatingToolbar,
  'status-bar': ZhStatusBar,
  'ai-diff': ZhAiDiff,
  comments: ZhComments,
  commands: ZhCommands,
  'keyboard-shortcuts': ZhKeyboardShortcuts,
  roadmap: ZhRoadmap,
};

export const docContentByLocale: Record<Locale, Record<DocSlug, MDXContent>> = {
  en: enContent,
  'zh-CN': zhContent,
};
