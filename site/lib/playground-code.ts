import { isBlockStyleId, styledBlock } from './block-style-groups.ts';
import {
  type BuilderTexts,
  blockEditorCode,
  languageExport,
  sampleImport,
  sampleProp,
} from './builder-code.ts';
import { chosenStyle, shownStyles } from './builder-styles.ts';
import type { StyleId } from './component-styles.ts';
import {
  effectiveConfig,
  exportedConfig,
  headingLevelList,
  type PlaygroundConfig,
} from './playground-config.ts';
import { uploadHelpers, valueDeclarations } from './playground-upload-code.ts';
import { editorProps } from './style-usage.ts';

/** What the file of a style exports. */
export type StyleNames = Partial<Record<StyleId, string>>;

function styleProps(config: PlaygroundConfig, names: StyleNames): string[] {
  const styles = shownStyles(config);
  return [
    ...styles.flatMap((id) =>
      isBlockStyleId(id)
        ? []
        : (editorProps(id, names[id] ?? '')?.split(/\n\s*/) ?? [])
    ),
    ...(styles.some(isBlockStyleId) ? ['blockStyles={blockStyles}'] : []),
  ];
}

function blockStylesLines(config: PlaygroundConfig, names: StyleNames) {
  const entries = shownStyles(config)
    .filter(isBlockStyleId)
    .map((id) => `  ${styledBlock(id)}: [${names[id]}],`);
  return entries.length > 0
    ? ['', 'const blockStyles = {', ...entries, '};']
    : [];
}

function truthyProp(value: boolean, name: string): string | null {
  return value ? name : null;
}

function falseProp(value: boolean, name: string): string | null {
  return value ? null : `${name}={false}`;
}

function toolbarProp(config: PlaygroundConfig): string | null {
  if (!config.toolbar) return 'toolbar={false}';
  if (chosenStyle(config.styles, 'toolbars')) return null;
  if (config.toolbarVariant === 'compact') return 'toolbar="compact"';
  return null;
}

function variantsProp(config: PlaygroundConfig): string | null {
  const entries = (
    [
      ['table', config.tableVariant],
      ['selectionToolbar', config.selectionToolbarVariant],
      ['heading', config.headingVariant],
      ['slashMenu', config.slashMenuVariant],
    ] as const
  ).filter(([, value]) => value !== 'default');
  if (entries.length === 0) return null;
  const body = entries.map(([key, value]) => `${key}: "${value}"`).join(', ');
  return `variants={{ ${body} }}`;
}

function propLines(config: PlaygroundConfig, styleNames: StyleNames): string[] {
  const language = languageExport(config);
  const lines = [
    'aria-label="Document"',
    'className="h-96"',
    toolbarProp(config),
    variantsProp(config),
    ...styleProps(config, styleNames),
    config.toolbar &&
    config.toolbarPosition === 'bottom' &&
    !chosenStyle(config.styles, 'toolbars')
      ? 'toolbarPosition="bottom"'
      : null,
    config.headingLevels === '1-4'
      ? null
      : `headingLevels={[${headingLevelList(config.headingLevels).join(', ')}]}`,
    falseProp(config.slashMenu, 'slashMenu'),
    falseProp(config.selectionToolbar, 'selectionToolbar'),
    truthyProp(config.comments, 'comments'),
    truthyProp(config.blockHandle, 'blockHandle'),
    truthyProp(config.headingLinks, 'headingLinks'),
    truthyProp(config.fullscreen, 'fullscreen'),
    falseProp(config.tableHoverActions, 'tableHoverActions'),
    falseProp(config.codeBlockWrap, 'codeBlockWrap'),
    truthyProp(config.statusBar, 'statusBar'),
    truthyProp(config.readOnly, 'readOnly'),
    falseProp(config.emoji, 'emoji'),
    truthyProp(config.textPatterns, 'textPatterns'),
    truthyProp(config.contextMenu, 'contextMenu'),
    falseProp(config.extendedNodes, 'extendedNodes'),
    truthyProp(config.embeds, 'embeds'),
    falseProp(config.equations, 'equations'),
    truthyProp(config.dictation, 'dictation'),
    truthyProp(config.mentions, 'mentions={people}'),
    truthyProp(config.completions, 'completions={phrases}'),
    truthyProp(
      config.uploadImage,
      config.imageUploadTarget === 'hosted'
        ? 'uploadImage={uploadHostedImage}'
        : 'uploadImage={readLocalImage}'
    ),
    truthyProp(config.uploadFile, 'uploadFile={readLocalFile}'),
    config.maxLength === null ? null : `maxLength={${config.maxLength}}`,
    config.placeholder
      ? `placeholder={${JSON.stringify(config.placeholder)}}`
      : null,
    language && !hasPanels(config) ? `messages={${language}}` : null,
  ];
  return lines.filter((line): line is string => line !== null);
}

function hasPanels(config: PlaygroundConfig): boolean {
  return Boolean(config.comments || config.suggestionsPanel);
}

function importLines(
  config: PlaygroundConfig,
  props: string[],
  styleNames: StyleNames
): string[] {
  const names = ['Editor'];
  if (config.comments) names.push('CommentsPanel');
  if (config.suggestionsPanel) names.push('SuggestionsPanel');
  const language = languageExport(config);
  if (language && hasPanels(config)) names.push('EditorMessagesProvider');
  const lines = [`import { ${names.join(', ')} } from 'heroui-editor';`];
  if (language)
    lines.push(
      `import { ${language} } from 'heroui-editor/locales/${config.locale}';`
    );
  if (config.uploadImage) {
    lines.push("import type { ImageUploader } from 'heroui-editor';");
  }
  if (config.uploadFile) {
    lines.push("import type { FileUploader } from 'heroui-editor';");
  }
  if (hasPanels(config)) {
    lines.push("import type { LexicalEditor } from 'heroui-editor/runtime';");
    lines.push("import { useState } from 'react';");
  }
  for (const id of shownStyles(config))
    lines.push(
      `import { ${styleNames[id]} } from '@/components/editor/${id}';`
    );
  if (props.includes(sampleProp)) lines.push(sampleImport);
  lines.push(...valueDeclarations(props));
  lines.push(...blockStylesLines(config, styleNames));
  return lines;
}

function panelLines(config: PlaygroundConfig): string[] {
  const lines: string[] = [];
  if (config.comments) {
    lines.push('      {editor ? <CommentsPanel editor={editor} /> : null}');
  }
  if (config.suggestionsPanel) {
    lines.push('      {editor ? <SuggestionsPanel editor={editor} /> : null}');
  }
  return lines;
}

function editorElement(config: PlaygroundConfig, props: string[]): string[] {
  const withPanels = hasPanels(config);
  const indent = withPanels ? '      ' : '    ';
  const allProps = withPanels ? [...props, 'onEditorReady={setEditor}'] : props;
  return [
    `${indent}<Editor`,
    ...allProps.map((prop) => `${indent}  ${prop}`),
    `${indent}/>`,
  ];
}

function componentLines(config: PlaygroundConfig, props: string[]): string[] {
  if (!hasPanels(config)) {
    return [
      'export default function MyEditor() {',
      '  return (',
      ...editorElement(config, props),
      '  );',
      '}',
    ];
  }
  const language = languageExport(config);
  const content = [
    '    <div className="flex min-w-0 flex-col gap-4">',
    ...editorElement(config, props),
    ...panelLines(config),
    '    </div>',
  ];
  return [
    'export default function MyEditor() {',
    '  const [editor, setEditor] = useState<LexicalEditor | null>(null);',
    '',
    '  return (',
    ...(language
      ? [
          `    <EditorMessagesProvider messages={${language}}>`,
          ...content.map((line) => `  ${line}`),
          '    </EditorMessagesProvider>',
        ]
      : content),
    '  );',
    '}',
  ];
}

/** A whole file to paste: only public API, and only what is not the default. */
export function generatePlaygroundCode(
  input: PlaygroundConfig,
  texts?: BuilderTexts,
  styleNames: StyleNames = {},
  hasSample = false
): string {
  if (input.kind !== 'full') return blockEditorCode(input, texts, hasSample);
  const config = effectiveConfig(input);
  const props = propLines(config, styleNames);
  if (hasSample) props.push(sampleProp);
  const lines = [
    "'use client';",
    '',
    ...importLines(config, props, styleNames),
    ...uploadHelpers(config),
    '',
    ...componentLines(config, props),
  ];
  return lines.join('\n') + '\n';
}

export function generatePlaygroundJson(input: PlaygroundConfig): string {
  return JSON.stringify(exportedConfig(input), null, 2) + '\n';
}
