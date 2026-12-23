import { Check, ChevronDown, Minus } from 'lucide-react';
import { Link } from 'wouter';
import { formatMessage } from '../../i18n/provider.tsx';
import type { Offer } from '../../lib/offer.ts';
import { CodeBlock } from '../code-block.tsx';
import { CodeTokens } from '../code-tokens.tsx';
import { CommandLine } from '../command-line.tsx';
import { InlineText } from '../inline-text.tsx';
import { useProMessages } from './messages.ts';
import Storage from './storage.mdx';
import Usage from './usage.mdx';

const commands = [
  'npx heroui-editor-pro login',
  'npx heroui-editor-pro add',
].join('\n');

/** The archive as it is unpacked, top level only. */
function Archive({ files, version }: { files: string[][]; version: string }) {
  return (
    <dl className="pro-archive">
      {files.map(([name, note]) => (
        <div key={name}>
          <dt>{formatMessage(name, { version })}</dt>
          <dd>{note}</dd>
        </div>
      ))}
    </dl>
  );
}

/** What happens after paying, with the code the buyer writes at each step. */
export function Install({ offer }: { offer: Offer }) {
  const { install } = useProMessages();
  const code: Record<string, React.ReactNode> = {
    download: <Archive files={install.files} version={offer.version} />,
    add: <CommandLine command={commands} />,
    show: <Usage components={{ CodeTokens, pre: CodeBlock }} />,
    server: <Storage components={{ CodeTokens, pre: CodeBlock }} />,
  };
  return (
    <section className="pro-wrap pro-section" aria-labelledby="pro-install">
      <h2 id="pro-install" className="pro-title">
        {install.title}
      </h2>
      <ol className="pro-steps">
        {install.steps.map(({ id, title, body }) => (
          <li key={id} className="pro-split">
            <div>
              <h3>{title}</h3>
              <p className="pro-body">{body}</p>
              {id === 'server' ? (
                <Link href="/docs/pro-overview" className="pro-link">
                  {install.manual}
                </Link>
              ) : null}
            </div>
            <div className="pro-code">{code[id]}</div>
          </li>
        ))}
      </ol>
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
          {compare.rows.map(({ id, name, free, paid }) => (
            <tr key={id}>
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
        {faq.items.map(({ question, answer }, index) => (
          // Limits, age and the mix-up with HeroUI Pro should not wait for a click.
          <details key={question} className="group" open={index < 4}>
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
