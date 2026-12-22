import type { ReactNode } from 'react';
import { Link } from 'wouter';

const tokenPattern = /(`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
const singleToken = /^(`[^`]+`|\[[^\]]+\]\([^)]+\))$/;
const linkPattern = /^\[([^\]]+)\]\(([^)]+)\)$/;
// Files such as /licenses/NOTICE.txt have one address in every language.
const filePattern = /\.[a-z0-9]+$/i;

function renderToken(
  token: string,
  key: string,
  linkClassName: string
): ReactNode {
  if (token.startsWith('`') && token.endsWith('`'))
    return (
      <code key={key} className="font-mono text-[0.9em]">
        {token.slice(1, -1)}
      </code>
    );
  const match = linkPattern.exec(token);
  if (!match) return token;
  const [, label, href] = match;
  if (/^\/(?!\/)/.test(href) && !filePattern.test(href))
    return (
      <Link key={key} href={href} className={linkClassName}>
        {label}
      </Link>
    );
  return (
    <a
      key={key}
      href={href}
      className={linkClassName}
      target={href.startsWith('http') ? '_blank' : undefined}
      rel={href.startsWith('http') ? 'noreferrer' : undefined}
    >
      {label}
    </a>
  );
}

/** Renders the small `code` and [link](/path) subset used in catalog copy. */
export function InlineText({
  text,
  linkClassName = 'text-(--accent-text) underline underline-offset-4',
}: {
  text: string;
  linkClassName?: string;
}) {
  const parts = text.split(tokenPattern).filter((part) => part.length > 0);
  return (
    <>
      {parts.map((part, index) => {
        const key = `${index}:${part}`;
        return singleToken.test(part)
          ? renderToken(part, key, linkClassName)
          : part;
      })}
    </>
  );
}
