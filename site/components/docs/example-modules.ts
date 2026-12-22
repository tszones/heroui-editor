import type { EditorProps } from 'heroui-editor';
import type { ComponentType } from 'react';
import {
  exampleVariantKey,
  type PreviewOptions,
} from '../../lib/example-options.ts';
import type { ExampleSource } from '../../lib/example-types.ts';

const examples = import.meta.glob<{ default: ComponentType<EditorProps> }>(
  '../../examples/*.tsx',
  { eager: true }
);
const sources = import.meta.glob<ExampleSource>('../../examples/*.tsx', {
  eager: true,
  query: '?example-source',
  import: 'default',
});

export function getExample(example: string) {
  const path = `../../examples/${example}.tsx`;
  const Demo = examples[path]?.default;
  const source = sources[path];
  if (!Demo || !source) throw new Error(`Unknown editor example: ${example}`);
  return { Demo, source };
}

/** The code a demo starts with, before any control is changed. */
export function exampleCode(example: string): string {
  const { source } = getExample(example);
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
