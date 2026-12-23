import type { ExampleModules } from './example-modules.ts';

export const modules: ExampleModules = {
  demos: import.meta.glob('../../examples/*.tsx', {
    eager: true,
    query: '?locale=zh-CN',
  }),
  sources: import.meta.glob('../../examples/*.tsx', {
    eager: true,
    query: '?example-source=zh-CN',
    import: 'default',
  }),
};
