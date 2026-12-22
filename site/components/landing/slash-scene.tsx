import {
  Code,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListChecks,
  Pilcrow,
  Quote,
  Table2,
} from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { useEditorMessages } from '../../../src/editor-messages.tsx';
import { useMessages } from '../../i18n/provider.tsx';
import { Scene } from './scene.tsx';
import { type Script, useReducedMotion, useStage } from './stage.ts';

const items = [
  { id: 'paragraph', hint: '', Icon: Pilcrow },
  { id: 'h1', hint: '#', Icon: Heading1 },
  { id: 'h2', hint: '##', Icon: Heading2 },
  { id: 'h3', hint: '###', Icon: Heading3 },
  { id: 'bullet', hint: '-', Icon: List },
  { id: 'check', hint: '[]', Icon: ListChecks },
  { id: 'quote', hint: '>', Icon: Quote },
  { id: 'code', hint: '```', Icon: Code },
  { id: 'table', hint: '3 × 3', Icon: Table2 },
];

interface SlashState {
  typed: string;
  menu: boolean;
  table: boolean;
}
const empty: SlashState = { typed: '', menu: false, table: false };
/** The scene opens on the full menu, so it is never a blank page. */
const start: SlashState = { typed: '/', menu: true, table: false };
const end: SlashState = { typed: '', menu: false, table: true };

function slashScript(set: (state: SlashState) => void): Script {
  return async ({ wait }) => {
    set(start);
    await wait(1100);
    for (const typed of ['/t', '/ta', '/tab']) {
      set({ typed, menu: true, table: false });
      await wait(190);
    }
    await wait(650);
    set(end);
    await wait(3400);
    set(empty);
    await wait(700);
  };
}

function Menu({ query, open }: { query: string; open: boolean }) {
  const labels = useEditorMessages().slash;
  // Same rule as the editor: visible label, hint and id all match.
  const matches = items.filter(({ id, hint }) =>
    `${labels[id]} ${hint} ${id}`.toLowerCase().includes(query)
  );
  return (
    <div
      className="slash-menu"
      data-open={open || undefined}
      style={{ '--rows': matches.length } as CSSProperties}
    >
      <div className="slash-menu-panel">
        {items.map(({ id, hint, Icon }) => {
          const row = matches.findIndex((match) => match.id === id);
          return (
            <div
              key={id}
              className="slash-menu-item"
              data-hidden={row < 0 || undefined}
              data-active={row === 0 || undefined}
              style={{ '--row': Math.max(row, 0) } as CSSProperties}
            >
              <Icon />
              {labels[id]}
              <kbd>{hint}</kbd>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SlashScene() {
  const { writing } = useMessages();
  const copy = writing.slash;
  const reduced = useReducedMotion();
  const [playing, setState] = useState(start);
  const state = reduced ? end : playing;
  const stage = useStage(slashScript(setState));
  return (
    <Scene
      stage={stage}
      label={copy.label}
      href="/examples/slash-menu"
      className="scene-slash"
    >
      <div className="slash-page" aria-hidden="true">
        <p className="slash-heading">{copy.heading}</p>
        <p>{copy.line}</p>
        <div className="slash-line" data-empty={state.table || undefined}>
          {state.typed}
          <span className="caret" />
        </div>
        <Menu query={state.typed.slice(1)} open={state.menu} />
        <div className="slash-table" data-open={state.table || undefined}>
          {copy.table.map((row, index) => (
            <div key={row[0]} style={{ '--row': index } as CSSProperties}>
              {row.map((cell) => (
                <span key={cell}>{cell}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </Scene>
  );
}
