export const mermaidLanguage = 'mermaid';

export function isMermaidLanguage(
  language: string | null | undefined
): boolean {
  return language === mermaidLanguage;
}
