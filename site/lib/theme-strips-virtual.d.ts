declare module 'virtual:theme-strips' {
  const themes: { preset: string; mode: 'light' | 'dark' }[];
  export default themes;
}
declare module 'virtual:theme-strips.css';
declare module 'virtual:theme-catalog' {
  const catalog: import('./theme-catalog.ts').ThemeCatalog;
  export default catalog;
}
