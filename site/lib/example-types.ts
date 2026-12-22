export type ExampleToken = {
  offset: number;
  content: string;
  light?: string;
  dark?: string;
};

export type ExampleCode = {
  code: string;
  lines: { number: number; tokens: ExampleToken[] }[];
};

export type ExampleSource = ExampleCode & {
  controls?: Record<string, boolean>;
  variants?: Record<string, ExampleCode>;
};
