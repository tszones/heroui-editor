import { readFileSync } from 'node:fs';

export type FrameworkGuide = {
  id: string;
  label: string;
  /** Commands shown before the package install, such as `npx astro add`. */
  commands: string[];
  packages: string[];
  files: { path: string; code: string }[];
};

const guides = {
  en: new URL('../site/docs/installation.mdx', import.meta.url),
  'zh-CN': new URL('../site/docs/zh-CN/installation.mdx', import.meta.url),
};

function readBlock(id: string, label: string, body: string): FrameworkGuide {
  const packages = body.match(/<PmTabs packageName="([^"]+)" \/>/)?.[1];
  if (!packages) throw new Error(`${label} has no install command`);
  const commands: string[] = [];
  const files: FrameworkGuide['files'] = [];
  // The line above a code block names the file it replaces.
  for (const [, intro, lang, code] of body.matchAll(
    /^(.+)\n\n```(\w+)\n([\s\S]*?)^```$/gm
  )) {
    if (lang === 'bash') commands.push(...code.trim().split('\n'));
    else {
      const path = intro.match(/`([^`]+)`/)?.[1];
      if (!path) throw new Error(`${label} has code without a file name`);
      files.push({ path, code });
    }
  }
  return { id, label, commands, packages: packages.split(' '), files };
}

/** Read the steps a visitor copies, so checks run exactly what the page says. */
export function installGuide(locale: keyof typeof guides = 'en') {
  const source = readFileSync(guides[locale], 'utf8');
  return [
    ...source.matchAll(
      /^<Framework id="([\w-]+)" label="([^"]+)">$([\s\S]*?)^<\/Framework>$/gm
    ),
  ].map(([, id, label, body]) => readBlock(id, label, body));
}
