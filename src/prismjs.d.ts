declare module 'prismjs' {
  export interface Token {
    type: string;
    content: string | Token | (string | Token)[];
  }
  const Prism: {
    languages: Record<string, unknown>;
    tokenize(text: string, grammar: unknown): (string | Token)[];
  };
  export default Prism;
}
