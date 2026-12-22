import { agentFiles, siteOrigin } from '../../site/lib/agent-content.ts';

const source = agentFiles(siteOrigin()).get('/_headers') ?? '';

function parseHeaderRules(source: string) {
  const rules = new Map<string, string[]>();
  let current: string | undefined;
  for (const line of source.split('\n')) {
    if (!line) continue;
    if (line.startsWith(' ')) {
      if (!current) throw new Error('Indented header before a rule path');
      rules.get(current)?.push(line.trim());
      continue;
    }
    if (rules.has(line)) throw new Error('Duplicate _headers rule: ' + line);
    current = line;
    rules.set(line, []);
  }
  return rules;
}

export const headerRules = () => parseHeaderRules(source);

/** `*` is any text and `:name` one path segment, as Cloudflare reads them. */
function matchHeaderRule(pattern: string, path: string) {
  const source = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:([a-z]\w*)/gi, '(?<$1>[^/]+)')
    .replace('*', '.*');
  return path.match(new RegExp(`^${source}$`));
}

/** What Cloudflare sends with this path, by the rules in `_headers`. */
export function headersFor(path: string) {
  const headers = new Map<string, string>();
  const rules = [...headerRules()].sort(([left], [right]) =>
    left < right ? -1 : left > right ? 1 : 0
  );
  for (const [pattern, lines] of rules) {
    const match = matchHeaderRule(pattern, path);
    if (!match) continue;
    for (const line of lines) {
      if (line.startsWith('! ')) {
        headers.delete(line.slice(2));
        continue;
      }
      const separator = line.indexOf(':');
      const value = line
        .slice(separator + 1)
        .replace(/:([a-z]\w*)/gi, (text, name) => match.groups?.[name] ?? text);
      headers.set(line.slice(0, separator).trim(), value.trim());
    }
  }
  return headers;
}
