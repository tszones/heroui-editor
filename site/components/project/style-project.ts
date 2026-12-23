import { isBlockStyleId, styledBlock } from '../../lib/block-style-groups.ts';
import { builderBlockIds } from '../../lib/builder-blocks.ts';
import { isStyleId } from '../../lib/component-styles.ts';
import {
  type InlineChipId,
  inlineChips,
  inlineParts,
} from '../../lib/inline-chips.ts';
import { defaultPlaygroundConfig } from '../../lib/playground-config.ts';
import { sampleMarkdown } from '../../lib/playground-sample.ts';
import { uploadHelpers } from '../../lib/playground-upload-code.ts';
import type { ProjectFiles } from '../../lib/project-files.ts';
import {
  type ReadyBlockId,
  readyBlocks,
  readyParts,
} from '../../lib/ready-blocks.ts';
import type { RegistryName } from '../../lib/registry-catalog.ts';
import { PUBLIC_SITE_ORIGIN } from '../../lib/site-origin.ts';
import { appCode, styleUsage } from '../../lib/style-usage.ts';
import { sampleState } from '../styles/block-samples.ts';
import { inlineSample } from '../styles/inline-samples.ts';
import { readySample } from '../styles/ready-samples.ts';
import {
  type ProjectPage,
  readSources,
  siteProject,
} from './project-source.ts';

const isReady = (file: string): file is ReadyBlockId =>
  readyBlocks.some(({ id }) => id === file);
const isInline = (file: string): file is InlineChipId =>
  inlineChips.some(({ id }) => id === file);

/** The document the page shows the style in, or the one of the Playground. */
function sampleOf(file: RegistryName, look: string, { t }: ProjectPage) {
  const { blockSamples, inline, ready } = t.componentStyles;
  if (isInline(file)) return inlineSample(file, look, inline.samples);
  if (isReady(file)) return readySample(file, look, ready.samples);
  if (isStyleId(file) && isBlockStyleId(file))
    return sampleState(
      styledBlock(file),
      file.slice(file.indexOf('-') + 1),
      blockSamples
    );
  return sampleMarkdown(t.playgroundDocument, builderBlockIds);
}

const uploadFile = () =>
  uploadHelpers({
    ...defaultPlaygroundConfig,
    uploadImage: true,
    imageUploadTarget: 'local',
    uploadFile: false,
  })
    .join('\n')
    .replace('const readLocalImage', 'export const uploadImage');

/** Without the reader, which is for the page that shows the document. */
function extensionUsage(file: ReadyBlockId | InlineChipId) {
  const name = [...readyBlocks, ...inlineChips].find(
    ({ id }) => id === file
  )?.name;
  return `import { Editor } from 'heroui-editor';
import { ${name} } from '@/components/editor/${file}';

const extensions = [${name}];

<Editor
  aria-label="Note"
  extensions={extensions}
/>`;
}

/** One style of the Components page in an editor with a sample document. */
export async function styleProject(
  file: RegistryName,
  look: string,
  page: ProjectPage
): Promise<ProjectFiles> {
  const sources = await readSources([
    file,
    ...(readyParts[file] ?? inlineParts[file] ?? []),
  ]);
  const usage =
    isReady(file) || isInline(file)
      ? extensionUsage(file)
      : isStyleId(file) && styleUsage(file, sources[file]);
  if (!usage) throw new Error(`${file} has no usage`);
  const sample = sampleOf(file, look, page);
  return siteProject(page, {
    app: appCode(usage),
    extra: usage.includes("'./upload-image'")
      ? {
          'src/upload-image.ts': `import type { ImageUploader } from 'heroui-editor';\n${uploadFile()}\n`,
        }
      : undefined,
    // Pictures of this site, for a project that runs elsewhere.
    sample: sample.replace(
      /(["(])\/samples\//g,
      `$1${PUBLIC_SITE_ORIGIN}/samples/`
    ),
    sources,
  });
}
