import { Check, ChevronDown, Minus } from 'lucide-react';
import { Link } from 'wouter';
import { CodeBlock } from '../code-block.tsx';
import { CodeTokens } from '../code-tokens.tsx';
import { CommandLine } from '../command-line.tsx';
import { InlineText } from '../inline-text.tsx';
import { useProMessages } from './messages.ts';
import Usage from './usage.mdx';

const commands = [
  'npx heroui-editor-pro login',
  'npx heroui-editor-pro add',
].join('\n');

export function Install() {
  const { install } = useProMessages();
  return (
    <section
      className="pro-wrap pro-section pro-split"
      aria-labelledby="pro-install"
    >
      <div>
        <h2 id="pro-install" className="pro-title">
          {install.title}
        </h2>
        <p className="pro-body">{install.body}</p>
        <p className="pro-body">{install.needs}</p>
        <Link href="/docs/pro-overview" className="pro-link">
          {install.manual}
        </Link>
      </div>
      <div className="pro-code">
        <CommandLine command={commands} />
        <Usage components={{ CodeTokens, pre: CodeBlock }} />
      </div>
    </section>
  );
}

function Cell({ value }: { value: string | boolean }) {
  const { compare } = useProMessages();
  if (typeof value === 'string') return value;
  const Icon = value ? Check : Minus;
  return (
    <>
      <Icon
        aria-hidden="true"
        className={value ? 'size-5 text-foreground' : 'size-5 text-muted'}
      />
      <span className="sr-only">{value ? compare.yes : compare.no}</span>
    </>
  );
}

export function Compare() {
  const { compare } = useProMessages();
  return (
    <section className="pro-wrap pro-section" aria-labelledby="pro-compare">
      <h2 id="pro-compare" className="pro-title">
        {compare.title}
      </h2>
      <p className="pro-body">{compare.body}</p>
      <table className="pro-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">{compare.feature}</span>
            </th>
            <th scope="col">{compare.free}</th>
            <th scope="col">{compare.paid}</th>
          </tr>
        </thead>
        <tbody>
          {compare.rows.map(({ name, free, paid }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>
                <Cell value={free} />
              </td>
              <td>
                <Cell value={paid} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function Questions() {
  const { faq } = useProMessages();
  return (
    <section
      className="pro-wrap pro-section pro-split"
      aria-labelledby="pro-faq"
    >
      <h2 id="pro-faq" className="pro-title">
        {faq.title}
      </h2>
      <div className="pro-faq">
        {faq.items.map(({ question, answer }) => (
          <details key={question} className="group">
            <summary>
              {question}
              <ChevronDown
                aria-hidden="true"
                className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180"
              />
            </summary>
            <div>
              <InlineText
                text={answer}
                linkClassName="text-foreground underline underline-offset-4"
              />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
