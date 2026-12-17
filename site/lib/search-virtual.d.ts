declare module 'virtual:editor-doc-search' {
  const sectionsByLocale: Record<
    import('../i18n/config.ts').Locale,
    Record<
      import('./doc-pages.ts').DocPage['slug'],
      import('./doc-search.ts').DocSearchEntry<
        import('./doc-pages.ts').DocPage
      >['sections']
    >
  >;
  export default sectionsByLocale;
}
