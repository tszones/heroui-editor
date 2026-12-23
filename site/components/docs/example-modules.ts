import type { EditorProps } from 'heroui-editor';
import { type ComponentType, use } from 'react';
import type { Locale } from '../../i18n/config.ts';
import { useI18n } from '../../i18n/provider.tsx';
import {
  exampleVariantKey,
  type PreviewOptions,
} from '../../lib/example-options.ts';
import type { ExampleSource } from '../../lib/example-types.ts';
import { loadPart } from '../../lib/stale-build.ts';

/** All examples in one language, by the path of their file. */
export type ExampleModules = {
  demos: Record<string, { default: ComponentType<EditorProps> }>;
  sources: Record<string, ExampleSource>;
};

const languages: Record<Locale, () => Promise<{ modules: ExampleModules }>> = {
  en: () => import('./examples-en.ts'),
  'zh-CN': () => import('./examples-zh-cn.ts'),
};
const loaded = new Map<Locale, Promise<{ modules: ExampleModules }>>();

/** A page downloads the examples in its own language only. */
export function loadExamples(locale: Locale) {
  let examples = loaded.get(locale);
  if (!examples) {
    examples = loadPart(languages[locale]);
    loaded.set(locale, examples);
  }
  return examples;
}

export function useExample(example: string) {
  const { modules } = use(loadExamples(useI18n().locale));
  const path = `../../examples/${example}.tsx`;
  const Demo = modules.demos[path]?.default;
  const source = modules.sources[path];
  if (!Demo || !source) throw new Error(`Unknown editor example: ${example}`);
  return { Demo, source };
}

/** The code a demo starts with, before any control is changed. */
export function useExampleCode(example: string): string {
  const { source } = useExample(example);
  return selectedSource(source, { ...source.controls }).code;
}

export function selectedSource(source: ExampleSource, values: PreviewOptions) {
  const selected = source.controls
    ? source.variants?.[exampleVariantKey(source.controls, values)]
    : source;
  if (!selected)
    throw new Error('Missing source variant for the current controls');
  return selected;
}
