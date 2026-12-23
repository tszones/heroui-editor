import { Check, Minus } from 'lucide-react';
import { Link } from 'wouter';
import { ProFilm } from './film.tsx';
import { useProMessages } from './messages.ts';

/** What an export from Notion becomes here, and what it cannot bring. */
export function Transfer() {
  const { transfer } = useProMessages();
  const lists = [
    { ...transfer.comes, Icon: Check },
    { ...transfer.stays, Icon: Minus },
  ];
  return (
    <section className="pro-wrap pro-section" aria-labelledby="pro-transfer">
      <h2 id="pro-transfer" className="pro-title">
        {transfer.title}
      </h2>
      <p className="pro-body">{transfer.body}</p>
      <Link href="/docs/pro-options#import-from-notion" className="pro-link">
        {transfer.manual}
      </Link>
      <ProFilm />
      <div className="pro-transfer">
        {lists.map(({ title, items, Icon }) => (
          <div key={title}>
            <h3>{title}</h3>
            <ul className="pro-list">
              {items.map((item) => (
                <li key={item}>
                  <Icon aria-hidden="true" className="size-5 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
