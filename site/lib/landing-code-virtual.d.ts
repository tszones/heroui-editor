declare module 'virtual:landing-code' {
  import type { ExampleCode } from './example-types.ts';
  import type { LandingSnippetId } from './landing-code.ts';

  const snippets: Record<LandingSnippetId, ExampleCode>;
  export default snippets;
}
