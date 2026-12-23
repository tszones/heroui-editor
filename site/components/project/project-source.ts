import { version } from '../../../package.json';
import type { Locale } from '../../i18n/config.ts';
import type { Messages } from '../../i18n/messages/index.ts';
import { builderBlockIds } from '../../lib/builder-blocks.ts';
import { shownStyles } from '../../lib/builder-styles.ts';
import type { ExampleSource } from '../../lib/example-types.ts';
import { generatePlaygroundCode } from '../../lib/playground-code.ts';
import type { PlaygroundConfig } from '../../lib/playground-config.ts';
import { sampleMarkdown } from '../../lib/playground-sample.ts';
import {
  type ProjectFiles,
  type ProjectParts,
  projectFiles,
} from '../../lib/project-files.ts';
import { PUBLIC_SITE_ORIGIN } from '../../lib/site-origin.ts';
import { styleExport } from '../../lib/style-usage.ts';
import { getCustomThemeSnapshot } from '../../lib/theme-editor-store.ts';
import { getThemeSnapshot } from '../../lib/theme-store.ts';
import { themeCss } from '../theme-stage/theme-css.ts';

/** Loaded with the first click: the example project and what fills it. */
const example = import.meta.glob<string>(
  [
    '../../../examples/vite/**/*.{ts,tsx,css,html,json}',
    '../../../examples/vite/.gitignore',
  ],
  { query: '?raw', import: 'default', eager: true }
);
const sources = import.meta.glob<ExampleSource>('../../registry/*.tsx', {
  query: '?registry-source',
  import: 'default',
});

const base = Object.fromEntries(
  Object.entries(example).map(([path, text]) => [
    path.slice('../../../examples/vite/'.length),
    text,
  ])
);

export type ProjectPage = { locale: Locale; t: Messages };

/** Fills in what every project of this site has in common. */
export function siteProject(
  { locale, t }: ProjectPage,
  parts: Pick<ProjectParts, 'app' | 'css' | 'extra' | 'sample' | 'sources'>
): ProjectFiles {
  return projectFiles({
    ...parts,
    base,
    version,
    iconsVersion: '0.561.0',
    language: locale,
    readme: t.project.readme,
  });
}

export async function readSources(names: readonly string[]) {
  return Object.fromEntries(
    await Promise.all(
      names.map(async (name) => {
        const { code } = await sources[`../../registry/${name}.tsx`]();
        return [name, code] as const;
      })
    )
  );
}

function chosenThemeCss(isPrivate: boolean) {
  const { preset } = getThemeSnapshot();
  if (preset === 'default') return undefined;
  const custom = getCustomThemeSnapshot();
  return themeCss(preset, isPrivate ? custom : { ...custom, customCss: '' });
}

/**
 * The editor somebody put together, with a sample document. What they typed
 * themselves only goes into a file on their own computer.
 */
export async function playgroundProject(
  config: PlaygroundConfig,
  page: ProjectPage,
  isPrivate: boolean
): Promise<ProjectFiles> {
  const chosen: PlaygroundConfig = {
    ...config,
    placeholder: isPrivate ? config.placeholder : '',
    // Uploading to this site only works on this site.
    imageUploadTarget: 'local',
  };
  const isFull = config.kind === 'full';
  const files = await readSources(isFull ? shownStyles(config) : []);
  const names = Object.fromEntries(
    Object.entries(files).map(([id, code]) => [id, styleExport(code)])
  );
  const blocks = isFull ? builderBlockIds : config.blocks;
  return siteProject(page, {
    app: generatePlaygroundCode(chosen, page.t.playground, names, true),
    css: chosenThemeCss(isPrivate),
    sample:
      config.kind === 'chat'
        ? undefined
        : sampleMarkdown(page.t.playgroundDocument, blocks, PUBLIC_SITE_ORIGIN),
    sources: files,
  });
}
