declare module '*?registry-source' {
  const source: import('./lib/example-types.ts').ExampleSource;
  export default source;
}

declare module '*?example-source=en' {
  const source: import('./lib/example-types.ts').ExampleSource;
  export default source;
}
