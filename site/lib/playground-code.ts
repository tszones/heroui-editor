import { effectiveConfig, type PlaygroundConfig } from './playground-config.ts';

function truthyProp(value: boolean, name: string): string | null {
  return value ? name : null;
}

function falseProp(value: boolean, name: string): string | null {
  return value ? null : `${name}={false}`;
}

function toolbarProp(config: PlaygroundConfig): string | null {
  if (!config.toolbar) return 'toolbar={false}';
  if (config.toolbarVariant === 'compact') return 'toolbar="compact"';
  return null;
}

function variantsProp(config: PlaygroundConfig): string | null {
  const entries = (
    [
      ['table', config.tableVariant],
      ['floatingToolbar', config.floatingToolbarVariant],
      ['heading', config.headingVariant],
      ['slashMenu', config.slashMenuVariant],
    ] as const
  ).filter(([, value]) => value !== 'default');
  if (entries.length === 0) return null;
  const body = entries.map(([key, value]) => `${key}: "${value}"`).join(', ');
  return `variants={{ ${body} }}`;
}

function editorProps(config: PlaygroundConfig): string[] {
  const language = languageExport(config);
  const lines = [
    'ariaLabel="Playground document"',
    'className="h-96"',
    toolbarProp(config),
    variantsProp(config),
    config.toolbar && config.toolbarPosition === 'bottom'
      ? 'toolbarPosition="bottom"'
      : null,
    falseProp(config.slashMenu, 'slashMenu'),
    falseProp(config.floatingToolbar, 'floatingToolbar'),
    truthyProp(config.comments, 'comments'),
    truthyProp(config.blockHandle, 'blockHandle'),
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
    config.maxLength === null ? null : `maxLength={${config.maxLength}}`,
    config.placeholder
      ? `placeholder={${JSON.stringify(config.placeholder)}}`
      : null,
    language && !hasPanels(config) ? `messages={${language}}` : null,
  ];
  return lines.filter((line): line is string => line !== null);
}

/** `ptBR` for `pt-BR`. The package speaks English by itself. */
function languageExport({ locale }: PlaygroundConfig): string | null {
  if (locale === 'inherit' || locale === 'en') return null;
  return locale.replace('-', '');
}

function hasPanels(config: PlaygroundConfig): boolean {
  return Boolean(config.comments || config.suggestionsPanel);
}

function valueDeclarations(props: string[]): string[] {
  const lines: string[] = [];
  if (props.includes('mentions={people}')) {
    lines.push(
      'const people = [',
      "  { id: 'design', name: 'Mina' },",
      "  { id: 'engineering', name: 'Leo' },",
      '];'
    );
  }
  if (props.includes('completions={phrases}')) {
    lines.push("const phrases = ['release notes', 'release checklist'];");
  }
  return lines.length > 0 ? ['', ...lines] : [];
}

function importLines(config: PlaygroundConfig, props: string[]): string[] {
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
  if (hasPanels(config)) {
    lines.push("import type { LexicalEditor } from 'heroui-editor/runtime';");
    lines.push("import { useState } from 'react';");
  }
  lines.push(...valueDeclarations(props));
  return lines;
}

function uploadHelper(config: PlaygroundConfig): string[] {
  if (config.imageUploadTarget === 'hosted') {
    return [
      '',
      'const uploadHostedImage: ImageUploader = async (file, signal) => {',
      '  const body = new FormData();',
      "  body.append('file', file);",
      "  const response = await fetch('/api/media', {",
      "    method: 'POST',",
      '    body,',
      "    credentials: 'include',",
      '    signal,',
      '  });',
      '  if (!response.ok) throw new Error("Upload failed (" + response.status + ")");',
      '  const data = (await response.json()) as { url: string };',
      '  return data.url;',
      '};',
    ];
  }
  return [
    '',
    'const readLocalImage: ImageUploader = (file, signal) => {',
    '  if (file.size > 2 * 1024 * 1024)',
    "    return Promise.reject(new Error('Choose an image up to 2 MB.'));",
    '  if (signal.aborted) return Promise.reject(signal.reason);',
    '  return new Promise((resolve, reject) => {',
    '    const reader = new FileReader();',
    '    const abort = () => reader.abort();',
    "    signal.addEventListener('abort', abort, { once: true });",
    '    reader.onloadend = () => {',
    "      signal.removeEventListener('abort', abort);",
    "      if (typeof reader.result === 'string') resolve(reader.result);",
    '      else reject(reader.error ?? signal.reason);',
    '    };',
    '    reader.readAsDataURL(file);',
    '  });',
    '};',
  ];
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
  const indent = withPanels ? '        ' : '      ';
  const allProps = withPanels ? [...props, 'onEditorReady={setEditor}'] : props;
  return [
    '      <Editor',
    ...allProps.map((prop) => indent + prop),
    '      />',
  ];
}

function componentLines(config: PlaygroundConfig, props: string[]): string[] {
  if (!hasPanels(config)) {
    return [
      'export function PlaygroundEditor() {',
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
    'export function PlaygroundEditor() {',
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

/** Minimal consumer snippet using only the public editor API and real props. */
export function generatePlaygroundCode(input: PlaygroundConfig): string {
  const config = effectiveConfig(input);
  const props = editorProps(config);
  const lines = [
    ...importLines(config, props),
    ...(config.uploadImage ? uploadHelper(config) : []),
    '',
    ...componentLines(config, props),
  ];
  return lines.join('\n') + '\n';
}

export function generatePlaygroundJson(input: PlaygroundConfig): string {
  return JSON.stringify(effectiveConfig(input), null, 2) + '\n';
}
