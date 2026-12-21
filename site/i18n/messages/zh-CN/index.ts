import { agentContent } from './agent.ts';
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
import { docGroups, docs } from './docs.ts';
import { exampleActions } from './example-actions.ts';
import { home } from './home.ts';
import { legal } from './legal.ts';
import { pages } from './pages.ts';
import { themes } from './themes.ts';

export const zhCN = {
  ...common,
  agentContent,
  legal,
  ...docs,
  ...home,
  ...pages,
  ...themes,
  docMeta,
  exampleCategories,
  exampleMeta,
  exampleActions,
  blockMeta,
  registryMeta,
  agentPromptsMeta,
  blockDemoLabels,
  blockPreviews,
  docGroups,
};
