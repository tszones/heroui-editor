declare module 'virtual:landing-code' {
  type ExampleCode = import('./example-types.ts').ExampleCode;
  type LandingSnippetId = import('./landing-code.ts').LandingSnippetId;

  const snippets: Record<LandingSnippetId, ExampleCode>;
  export default snippets;
}
