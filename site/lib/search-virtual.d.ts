declare module 'virtual:editor-doc-search' {
  const sections: Record<
    import('./doc-pages.ts').DocPage['slug'],
    import('./doc-search.ts').DocSearchEntry<
      import('./doc-pages.ts').DocPage
    >['sections']
  >;
  export default sections;
}
