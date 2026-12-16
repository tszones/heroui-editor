import {
  Blocks as BlocksIcon,
  BookOpen,
  Command,
  FileCode,
  FileJson,
  Keyboard,
  ListPlus,
  type LucideIcon,
  Palette,
  PanelBottom,
  PanelTop,
  Puzzle,
  Rocket,
  Route,
  SquarePen,
  Terminal,
  TextSelect,
} from 'lucide-react';
import type { MDXContent } from 'mdx/types';

import AiTools from '../docs/ai-tools.mdx';
import Blocks from '../docs/blocks.mdx';
import Commands from '../docs/commands.mdx';
import ContentState from '../docs/content-state.mdx';
import Editor from '../docs/editor.mdx';
import Extensions from '../docs/extensions.mdx';
import FloatingToolbar from '../docs/floating-toolbar.mdx';
import Installation from '../docs/installation.mdx';
import Introduction from '../docs/introduction.mdx';
import KeyboardShortcuts from '../docs/keyboard-shortcuts.mdx';
import Markdown from '../docs/markdown.mdx';
import QuickStart from '../docs/quick-start.mdx';
import Roadmap from '../docs/roadmap.mdx';
import SlashMenu from '../docs/slash-menu.mdx';
import SourceRegistry from '../docs/source-registry.mdx';
import StatusBar from '../docs/status-bar.mdx';
import Theming from '../docs/theming.mdx';
import Toolbar from '../docs/toolbar.mdx';

import { docCatalog } from './doc-catalog.ts';

export { type DocGroup, docGroups } from './doc-catalog.ts';

type Metadata = (typeof docCatalog)[number];
type Presentation = { icon: LucideIcon; content: MDXContent };
export type DocPage = Metadata & Presentation;

const presentation: Record<Metadata['slug'], Presentation> = {
  introduction: { icon: BookOpen, content: Introduction },
  installation: { icon: Terminal, content: Installation },
  'quick-start': { icon: Rocket, content: QuickStart },
  'source-registry': { icon: FileCode, content: SourceRegistry },
  'ai-tools': { icon: Terminal, content: AiTools },
  blocks: { icon: BlocksIcon, content: Blocks },
  'content-state': { icon: FileJson, content: ContentState },
  markdown: { icon: FileCode, content: Markdown },
  theming: { icon: Palette, content: Theming },
  extensions: { icon: Puzzle, content: Extensions },
  editor: { icon: SquarePen, content: Editor },
  toolbar: { icon: PanelTop, content: Toolbar },
  'slash-menu': { icon: ListPlus, content: SlashMenu },
  'floating-toolbar': { icon: TextSelect, content: FloatingToolbar },
  'status-bar': { icon: PanelBottom, content: StatusBar },
  commands: { icon: Command, content: Commands },
  'keyboard-shortcuts': { icon: Keyboard, content: KeyboardShortcuts },
  roadmap: { icon: Route, content: Roadmap },
};

export const docPages: DocPage[] = docCatalog.map((page) => ({
  ...page,
  ...presentation[page.slug],
}));
