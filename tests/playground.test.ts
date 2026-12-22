import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import ts from 'typescript';
import { messages } from '../site/i18n/messages/index.ts';
import { agentFiles, siteOrigin } from '../site/lib/agent-content.ts';
import { pageMarkdown } from '../site/lib/markdown-routes.ts';
import {
  generatePlaygroundCode,
  generatePlaygroundJson,
} from '../site/lib/playground-code.ts';
import {
  decodeConfigParam,
  defaultPlaygroundConfig,
  effectiveConfig,
  encodeConfigParam,
  normalizeConfig,
  type PlaygroundConfig,
  playgroundPresets,
  readConfigFromSearch,
  shareUrlFor,
} from '../site/lib/playground-config.ts';

const root = join(import.meta.dir, '..');

function fixtureConfig(): PlaygroundConfig {
  return {
    ...defaultPlaygroundConfig,
    toolbar: false,
    floatingToolbar: false,
    tableHoverActions: false,
    codeBlockWrap: false,
    comments: true,
    statusBar: false,
    emoji: false,
    extendedNodes: true,
    embeds: false,
    equations: false,
    dictation: true,
    textPatterns: false,
    contextMenu: false,
    mentions: false,
    completions: false,
    suggestionsPanel: true,
    uploadImage: false,
    imageUploadTarget: 'local',
    maxLength: 120,
    placeholder: 'Write "notes"\nhere',
    locale: 'ar',
  };
}

function compileGeneratedFixtures(codes: string[]) {
  const configPath = join(root, 'tsconfig.json');
  const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, root);
  const options: ts.CompilerOptions = {
    ...parsed.options,
    noEmit: true,
    skipLibCheck: true,
    jsx: ts.JsxEmit.ReactJSX,
  };
  const virtualRoot = join(root, 'site/lib').replaceAll('\\', '/');
  const files = new Map(
    codes.map((code, index) => [
      `${virtualRoot}/__playground_fixture_${index}.tsx`,
      code,
    ])
  );
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  const fileExists = host.fileExists.bind(host);
  const readFile = host.readFile.bind(host);
  host.getSourceFile = (fileName, languageVersion, onError, fresh) => {
    const virtual = files.get(fileName);
    if (virtual !== undefined) {
      return ts.createSourceFile(
        fileName,
        virtual,
        languageVersion,
        true,
        ts.ScriptKind.TSX
      );
    }
    return getSourceFile(fileName, languageVersion, onError, fresh);
  };
  host.fileExists = (fileName) => files.has(fileName) || fileExists(fileName);
  host.readFile = (fileName) => files.get(fileName) ?? readFile(fileName);
  const program = ts.createProgram([...files.keys()], options, host);
  return ts.getPreEmitDiagnostics(program).map((diagnostic) => {
    const message = ts.flattenDiagnosticMessageText(
      diagnostic.messageText,
      '\n'
    );
    const where = diagnostic.file
      ? `${diagnostic.file.fileName}:${diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start ?? 0).line + 1}`
      : '';
    return `${where} ${message}`;
  });
}

describe('Playground configuration', () => {
  test('presets and URL parameters resolve to normalized editable configs', () => {
    expect(readConfigFromSearch('?preset=comments').comments).toBe(true);
    const enabled = readConfigFromSearch('?preset=minimal&enable=embeds');
    expect(enabled.extendedNodes).toBe(true);
    expect(enabled.embeds).toBe(true);
    expect(enabled.toolbar).toBe(false);
    expect(readConfigFromSearch('?capability=comments').comments).toBe(true);
    const encoded = encodeConfigParam(fixtureConfig());
    expect(decodeConfigParam(encoded)).toEqual(fixtureConfig());
    expect(readConfigFromSearch(`?config=${encoded}`)).toEqual(fixtureConfig());
    expect(readConfigFromSearch('?preset=unknown&config=bad')).toEqual(
      defaultPlaygroundConfig
    );
  });

  test('sharing keeps the route, locale and unrelated parameters', () => {
    const url = shareUrlFor(
      { ...defaultPlaygroundConfig, comments: true },
      'https://heroui-editor.tszones.com/zh-CN/playground?utm=docs#editor'
    );
    const parsed = new URL(url);
    expect(parsed.pathname).toBe('/zh-CN/playground');
    expect(parsed.searchParams.get('utm')).toBe('docs');
    expect(parsed.hash).toBe('#editor');
    expect(parsed.searchParams.get('preset')).toBeNull();
    expect(decodeConfigParam(parsed.searchParams.get('config') ?? '')).toEqual({
      ...defaultPlaygroundConfig,
      comments: true,
    });
    expect(
      shareUrlFor(
        defaultPlaygroundConfig,
        'https://heroui-editor.tszones.com/playground?config=old'
      )
    ).toBe('https://heroui-editor.tszones.com/playground');
  });

  test('extended node gating and unknown input fall back safely', () => {
    const gated = effectiveConfig({
      ...defaultPlaygroundConfig,
      extendedNodes: false,
      comments: true,
      embeds: true,
      equations: true,
      suggestionsPanel: true,
    });
    expect(gated.comments).toBe(false);
    expect(gated.embeds).toBe(false);
    expect(gated.equations).toBe(false);
    expect(gated.suggestionsPanel).toBe(false);
    expect(
      normalizeConfig({ toolbar: 'yes', maxLength: -2, locale: 'xx' })
    ).toEqual(defaultPlaygroundConfig);
    expect(normalizeConfig({ maxLength: 80 }).maxLength).toBe(80);
  });

  test('JSON export matches the effective config and code avoids fake installs', () => {
    const config = fixtureConfig();
    expect(JSON.parse(generatePlaygroundJson(config))).toEqual(
      effectiveConfig(config)
    );
    const code = generatePlaygroundCode(config);
    expect(code).toContain('heroui-editor');
    expect(code).not.toMatch(/(?:bun|npm|pnpm|yarn) (?:add|install)/);
    expect(code).not.toContain('toolbar={true}');
    expect(code).toContain('maxLength={120}');
    expect(code).toContain("import { ar } from 'heroui-editor/locales/ar';");
    expect(code).toContain('<EditorMessagesProvider messages={ar}>');
    expect(code).toMatch(/CommentsPanel.*SuggestionsPanel/s);
  });
});

describe('Playground table hover actions', () => {
  test('presets and capability deep links configure tableHoverActions', () => {
    expect(readConfigFromSearch('?preset=minimal').tableHoverActions).toBe(
      false
    );
    expect(
      readConfigFromSearch('?preset=writing&enable=tableHoverActions')
        .tableHoverActions
    ).toBe(true);
    expect(readConfigFromSearch('?preset=minimal').tableHoverActions).toBe(
      false
    );
    expect(
      readConfigFromSearch('?preset=minimal&enable=tableHoverActions')
        .tableHoverActions
    ).toBe(true);
  });

  test('generated JSON and TSX include the real tableHoverActions prop', () => {
    expect(fixtureConfig().tableHoverActions).toBe(false);
    expect(generatePlaygroundCode(fixtureConfig())).toContain(
      'tableHoverActions={false}'
    );
    expect(
      generatePlaygroundCode({
        ...defaultPlaygroundConfig,
        tableHoverActions: true,
      })
    ).not.toContain('tableHoverActions');
    expect(
      generatePlaygroundJson({
        ...defaultPlaygroundConfig,
        tableHoverActions: false,
      })
    ).toContain('"tableHoverActions": false');
  });

  test('codeBlockWrap defaults on and round-trips through JSON, TSX, URL and normalize', () => {
    expect(defaultPlaygroundConfig.codeBlockWrap).toBe(true);
    expect(readConfigFromSearch('?preset=writing').codeBlockWrap).toBe(true);
    const off = { ...defaultPlaygroundConfig, codeBlockWrap: false };
    expect(decodeConfigParam(encodeConfigParam(off))).toEqual(off);
    expect(readConfigFromSearch(`?config=${encodeConfigParam(off)}`)).toEqual(
      off
    );
    expect(JSON.parse(generatePlaygroundJson(off)).codeBlockWrap).toBe(false);
    expect(generatePlaygroundCode(off)).toContain('codeBlockWrap={false}');
    expect(generatePlaygroundCode(defaultPlaygroundConfig)).not.toContain(
      'codeBlockWrap'
    );
    expect(normalizeConfig({ codeBlockWrap: 'no' }).codeBlockWrap).toBe(true);
    expect(normalizeConfig({ codeBlockWrap: false }).codeBlockWrap).toBe(false);
  });
});

describe('Playground hosted image uploads', () => {
  test('target defaults to local and old configs without it stay compatible', () => {
    expect(defaultPlaygroundConfig.imageUploadTarget).toBe('local');
    expect(
      normalizeConfig({ ...fixtureConfig(), imageUploadTarget: 'hosted' })
        .imageUploadTarget
    ).toBe('hosted');
    expect(
      normalizeConfig({ ...fixtureConfig(), imageUploadTarget: 'remote' })
        .imageUploadTarget
    ).toBe('local');
    const legacy = { ...fixtureConfig() };
    delete (legacy as Partial<PlaygroundConfig>).imageUploadTarget;
    expect(normalizeConfig(legacy).imageUploadTarget).toBe('local');
    expect(
      decodeConfigParam(encodeConfigParam(legacy))?.imageUploadTarget
    ).toBe('local');
  });

  test('generated code selects the local or hosted uploader accurately', () => {
    const local = generatePlaygroundCode({
      ...defaultPlaygroundConfig,
      uploadImage: true,
      imageUploadTarget: 'local',
    });
    expect(local).toContain('uploadImage={readLocalImage}');
    expect(local).toContain('FileReader');
    expect(local).not.toContain('fetch(');
    const hosted = generatePlaygroundCode({
      ...defaultPlaygroundConfig,
      uploadImage: true,
      imageUploadTarget: 'hosted',
    });
    expect(hosted).toContain('uploadImage={uploadHostedImage}');
    expect(hosted).toContain("fetch('/api/media'");
    expect(hosted).toContain("body.append('file', file)");
    expect(hosted).toContain("credentials: 'include'");
    expect(hosted).not.toContain('readLocalImage');
    expect(
      JSON.parse(
        generatePlaygroundJson({
          ...defaultPlaygroundConfig,
          imageUploadTarget: 'hosted',
        })
      ).imageUploadTarget
    ).toBe('hosted');
  });
});

describe('Playground toolbar layout', () => {
  test('compact, top and bottom presets round-trip and emit real props', () => {
    const compact = readConfigFromSearch('?preset=compact');
    const top = readConfigFromSearch('?preset=toolbar-top');
    const bottom = readConfigFromSearch('?preset=toolbar-bottom');
    expect(compact.toolbarVariant).toBe('compact');
    expect(compact.toolbarPosition).toBe('top');
    expect(compact.toolbar).toBe(true);
    expect(top.toolbarVariant).toBe('full');
    expect(top.toolbarPosition).toBe('top');
    expect(bottom.toolbarPosition).toBe('bottom');
    expect(bottom).not.toEqual(top);
    expect(top).not.toEqual(defaultPlaygroundConfig);
    expect(decodeConfigParam(encodeConfigParam(bottom))).toEqual(bottom);
    expect(generatePlaygroundCode(compact)).toContain('toolbar="compact"');
    expect(generatePlaygroundCode(compact)).not.toContain('toolbarPosition');
    expect(generatePlaygroundCode(bottom)).toContain(
      'toolbarPosition="bottom"'
    );
    expect(generatePlaygroundCode(top)).not.toContain('toolbarPosition');
    expect(generatePlaygroundCode(top)).not.toContain('toolbar=');
    expect(generatePlaygroundCode(defaultPlaygroundConfig)).not.toContain(
      'toolbarPosition'
    );
    expect(
      normalizeConfig({
        toolbarVariant: 'mini',
        toolbarPosition: 'side',
      }).toolbarVariant
    ).toBe('full');
    expect(normalizeConfig({ toolbarPosition: 'side' }).toolbarPosition).toBe(
      'top'
    );
  });
});

describe('Playground editor variants', () => {
  test('defaults round-trip and unknown values fall back', () => {
    expect(defaultPlaygroundConfig.tableVariant).toBe('default');
    expect(defaultPlaygroundConfig.floatingToolbarVariant).toBe('default');
    expect(defaultPlaygroundConfig.headingVariant).toBe('default');
    expect(defaultPlaygroundConfig.slashMenuVariant).toBe('default');
    expect(generatePlaygroundCode(defaultPlaygroundConfig)).not.toContain(
      'variants='
    );
    expect(
      normalizeConfig({
        tableVariant: 'grid',
        floatingToolbarVariant: 'bubble',
        headingVariant: 'poster',
        slashMenuVariant: 'wide',
      })
    ).toMatchObject({
      tableVariant: 'default',
      floatingToolbarVariant: 'default',
      headingVariant: 'default',
      slashMenuVariant: 'default',
    });
    const legacy = { ...defaultPlaygroundConfig };
    delete (legacy as Partial<PlaygroundConfig>).tableVariant;
    delete (legacy as Partial<PlaygroundConfig>).headingVariant;
    expect(normalizeConfig(legacy).tableVariant).toBe('default');
    expect(normalizeConfig(legacy).headingVariant).toBe('default');
  });

  test('combined variants survive URL, JSON and TSX generation', () => {
    const config = {
      ...defaultPlaygroundConfig,
      tableVariant: 'striped' as const,
      floatingToolbarVariant: 'pill' as const,
      headingVariant: 'editorial' as const,
      slashMenuVariant: 'compact' as const,
    };
    expect(decodeConfigParam(encodeConfigParam(config))).toEqual(config);
    expect(
      readConfigFromSearch(`?config=${encodeConfigParam(config)}`)
    ).toEqual(config);
    expect(shareUrlFor(config, 'https://editor.example/playground')).toContain(
      'config='
    );
    const json = JSON.parse(generatePlaygroundJson(config));
    expect(json.tableVariant).toBe('striped');
    expect(json.floatingToolbarVariant).toBe('pill');
    expect(json.headingVariant).toBe('editorial');
    expect(json.slashMenuVariant).toBe('compact');
    const code = generatePlaygroundCode(config);
    expect(code).toContain(
      'variants={{ table: "striped", floatingToolbar: "pill", heading: "editorial", slashMenu: "compact" }}'
    );
    const partial = generatePlaygroundCode({
      ...defaultPlaygroundConfig,
      tableVariant: 'card',
      slashMenuVariant: 'spacious',
    });
    expect(partial).toContain(
      'variants={{ table: "card", slashMenu: "spacious" }}'
    );
    expect(partial).not.toContain('floatingToolbar:');
    expect(readConfigFromSearch('?preset=writing').headingVariant).toBe(
      'default'
    );
  });
});

describe('Generated Playground snippets compile', () => {
  test('every preset and a mixed configuration typechecks against the public API', () => {
    const codes = [
      ...playgroundPresets.map((preset) =>
        generatePlaygroundCode(preset.config)
      ),
      generatePlaygroundCode(fixtureConfig()),
      generatePlaygroundCode({
        ...defaultPlaygroundConfig,
        uploadImage: true,
        imageUploadTarget: 'hosted',
      }),
      generatePlaygroundCode({
        ...defaultPlaygroundConfig,
        tableVariant: 'card',
        floatingToolbarVariant: 'minimal',
        headingVariant: 'compact',
        slashMenuVariant: 'spacious',
      }),
    ];
    expect(compileGeneratedFixtures(codes)).toEqual([]);
  }, 120_000);
});

describe('Playground static assets', () => {
  test('Markdown, sitemap and route metadata include both locales', () => {
    const files = agentFiles(siteOrigin());
    const origin = siteOrigin();
    const en = files.get('/playground.md') ?? '';
    const zh = files.get('/zh-CN/playground.md') ?? '';
    expect(pageMarkdown('/playground')).toBe('/playground.md');
    expect(pageMarkdown('/zh-CN/playground')).toBe('/zh-CN/playground.md');
    expect(en).toStartWith('# Playground\n');
    expect(zh).toStartWith('# Playground\n');
    expect(en).toContain(messages.en.agentContent.playgroundUsage);
    expect(zh).toContain(messages['zh-CN'].agentContent.playgroundUsage);
    expect(en).not.toMatch(/bun add heroui-editor/);
    expect(files.get('/sitemap.xml')).toContain(
      `<loc>${origin}/playground</loc>`
    );
    expect(files.get('/sitemap.xml')).toContain(
      `<loc>${origin}/zh-CN/playground</loc>`
    );
    expect(files.get('/_redirects')).toContain('/playground/ /playground');
    expect(files.get('/_headers')).toContain(
      '/zh-CN/playground\n  Link: </zh-CN/playground.md>'
    );
  });
});
