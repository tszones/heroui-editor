import type { ExampleModules } from './example-modules.ts';

export const modules: ExampleModules = {
  demos: import.meta.glob('../../examples/*.tsx', { eager: true }),
  sources: import.meta.glob('../../examples/*.tsx', {
    eager: true,
    query: '?example-source=en',
    import: 'default',
  }),
};
