/** Text files by their path in the project. */
export type ProjectFiles = Readonly<Record<string, string>>;

export type ProjectParts = {
  /** `examples/vite`, which the tests keep like the installation page. */
  base: ProjectFiles;
  /** The version of this site, which its code is written for. */
  version: string;
  iconsVersion: string;
  /** The whole `src/app.tsx`. */
  app: string;
  /** The document it opens with: Markdown or a saved state. */
  sample?: string;
  /** Copied styles by their name, for `@/components/editor/`. */
  sources?: ProjectFiles;
  /** Goes after the styles of the editor. */
  css?: string;
  language?: string;
  readme: string;
  /** More files of the example, by path. */
  extra?: ProjectFiles;
};

export const startFile = 'src/app.tsx';

const templateText = (text: string) =>
  `\`${text.replace(/[\\`]|\$(?=\{)/g, '\\$&')}\``;

/** Written out, so everybody gets the versions this was tried with. */
function manifest(
  source: string,
  { version, iconsVersion }: ProjectParts,
  hasIcons: boolean
) {
  const { dependencies, devDependencies, ...rest } = JSON.parse(source);
  const exact = (list: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(list)
        .map(([name, range]) => [name, range.replace(/^\^/, '')])
        .sort(([a], [b]) => (a < b ? -1 : 1))
    );
  const project = {
    ...rest,
    name: 'my-editor',
    dependencies: exact({
      ...dependencies,
      'heroui-editor': version,
      ...(hasIcons ? { 'lucide-react': iconsVersion } : {}),
    }),
    // Vite's declarations reference Node even in a browser-only project.
    devDependencies: exact({ '@types/node': '22.20.8', ...devDependencies }),
  };
  return `${JSON.stringify(project, null, 2)}\n`;
}

/** `@/` as in the copied code. Vite reads it from the TypeScript settings. */
function withAlias(files: Record<string, string>) {
  files['tsconfig.json'] = files['tsconfig.json'].replace(
    '"compilerOptions": {',
    '"compilerOptions": {\n    "paths": { "@/*": ["./src/*"] },'
  );
  files['vite.config.ts'] = files['vite.config.ts'].replace(
    'defineConfig({',
    'defineConfig({\n  resolve: { tsconfigPaths: true },'
  );
}

/** A Vite project that runs the code of this page. */
export function projectFiles(parts: ProjectParts): ProjectFiles {
  const { app, base, css, extra, language, readme, sample } = parts;
  const sources = Object.entries(parts.sources ?? {});
  const files: Record<string, string> = { ...base, ...extra };
  for (const [name, code] of sources)
    files[`src/components/editor/${name}.tsx`] = code;
  if (sources.length > 0) withAlias(files);
  files[startFile] = app;
  if (sample)
    files['src/sample.ts'] = `export const sample = ${templateText(sample)};\n`;
  if (css) files['src/index.css'] += `\n${css}`;
  if (language)
    files['index.html'] = files['index.html'].replace(
      'lang="en"',
      `lang="${language}"`
    );
  const hasIcons = [app, ...sources.map(([, code]) => code)].some((code) =>
    code.includes("from 'lucide-react'")
  );
  files['package.json'] = manifest(base['package.json'], parts, hasIcons);
  files['README.md'] = readme;
  return files;
}
