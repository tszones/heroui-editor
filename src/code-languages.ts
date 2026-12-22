/** Language values written to `CodeNode.setLanguage`. Plain text keeps `null`. */
export const codeLanguages = [
  { value: null, label: 'Plain text' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'jsx', label: 'JSX' },
  { value: 'tsx', label: 'TSX' },
  { value: 'json', label: 'JSON' },
  { value: 'bash', label: 'Shell' },
  { value: 'css', label: 'CSS' },
  { value: 'html', label: 'HTML' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'mermaid', label: 'Mermaid' },
  { value: 'python', label: 'Python' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'sql', label: 'SQL' },
  { value: 'yaml', label: 'YAML' },
] as const;

export type CodeLanguage = (typeof codeLanguages)[number]['value'];

const languageAliases = new Map([
  ['js', 'javascript'],
  ['ts', 'typescript'],
  ['sh', 'bash'],
  ['shell', 'bash'],
  ['zsh', 'bash'],
  ['shell-session', 'bash'],
  ['py', 'python'],
  ['yml', 'yaml'],
  ['md', 'markdown'],
  ['golang', 'go'],
  ['c++', 'cpp'],
  ['c#', 'csharp'],
]);
const plainLanguages = new Set([
  '',
  'plain',
  'plaintext',
  'plain text',
  'text',
  'txt',
]);

/** The stored value for a language name written by another application. */
export function codeLanguageValue(name: string): string | null {
  const value = name.trim().toLowerCase();
  return plainLanguages.has(value)
    ? null
    : (languageAliases.get(value) ?? value);
}

export function codeLanguageLabel(language: string | null): string {
  if (!language) return 'Plain text';
  const name = languageAliases.get(language) ?? language;
  return codeLanguages.find((entry) => entry.value === name)?.label ?? language;
}
