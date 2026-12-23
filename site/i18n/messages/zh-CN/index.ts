import { agentContent } from './agent.ts';
import { apiReference } from './api-reference.ts';
import { blockPreviews } from './block-previews.ts';
import {
  agentPromptsMeta,
  blockDemoLabels,
  blockMeta,
  registryMeta,
} from './catalog-blocks.ts';
import { docMeta } from './catalog-docs.ts';
import { exampleCategories, exampleMeta } from './catalog-examples.ts';
import { common } from './common.ts';
import { componentStyles } from './components.ts';
import { docGroups, docs } from './docs.ts';
import { exampleActions } from './example-actions.ts';
import { home } from './home.ts';
import { markdownTool } from './markdown-tool.ts';
import { pages } from './pages.ts';
import { playgroundDocument } from './playground-document.ts';
import { recipeDemo } from './recipe-demos.ts';
import { searchTitles } from './search-titles.ts';
import { templateStyles } from './templates.ts';
import { themes } from './themes.ts';

export const zhCN = {
  ...common,
  agentContent,
  ...docs,
  ...home,
  ...pages,
  markdownTool,
  playgroundDocument,
  ...themes,
  componentStyles,
  templateStyles,
  docMeta,
  searchTitles,
  exampleCategories,
  exampleMeta,
  exampleActions,
  blockMeta,
  registryMeta,
  agentPromptsMeta,
  blockDemoLabels,
  blockPreviews,
  docGroups,
  recipeDemo,
  apiReference,
};
