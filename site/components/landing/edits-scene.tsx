import { Button } from '@heroui/react';
import { useRef, useState } from 'react';
import { useEditorMessages } from '../../../src/editor-messages.tsx';
import { useMessages } from '../../i18n/provider.tsx';
import { flip, leaveThenFlip } from './flip.ts';
import { Scene } from './scene.tsx';
import { type Script, useStage } from './stage.ts';

type Segment = { text: string } | { change: string; from: string; to: string };
type Decision = 'accept' | 'reject';
type Decisions = Partial<Record<string, Decision>>;

/** Reads `The [draft→final copy] is ready` into text and numbered changes. */
export function parseSuggestions(lines: readonly string[]): Segment[][] {
  let count = 0;
  return lines.map((line) =>
    line.split(/(\[[^\]]*\])/).flatMap((text): Segment[] => {
      if (!text) return [];
      if (!text.startsWith('[')) return [{ text }];
      const [from = '', to = ''] = text.slice(1, -1).split('→');
      count += 1;
      return [{ change: String(count), from, to }];
    })
  );
}

/** Words move and wrap on their own, so no line starts with a space. */
const words = (text: string) => text.match(/^\s+|\S+\s*/g) ?? [];

function Change({
  part,
  decision,
}: {
  part: Extract<Segment, { change: string }>;
  decision?: Decision;
}) {
  const { change, from, to } = part;
  return (
    <>
      {decision === 'accept' || !from ? null : (
        <del
          data-flip={`${change}-from`}
          data-leaves={`${change}-accept`}
          data-settled={decision ? '' : undefined}
        >
          {from}
        </del>
      )}
      {decision === 'reject' || !to ? null : (
        <ins
          data-flip={`${change}-to`}
          data-leaves={`${change}-reject`}
          data-settled={decision ? '' : undefined}
        >
          {to}
        </ins>
      )}
    </>
  );
}

function Draft({ decisions }: { decisions: Decisions }) {
  const { lines } = useMessages().writing.edits;
  return (
    <div className="edits-draft">
      {parseSuggestions(lines).map((line, index) => (
        <p key={lines[index]}>
          {line.map((part) =>
            'change' in part ? (
              <Change
                key={part.change}
                part={part}
                decision={decisions[part.change]}
              />
            ) : (
              words(part.text).map((word) => (
                <span key={word} data-flip={`${index}${word}`}>
                  {word}
                </span>
              ))
            )
          )}
        </p>
      ))}
    </div>
  );
}

function Pending({
  decisions,
  pressed,
  onDecide,
  onReset,
}: {
  decisions: Decisions;
  pressed: string | null;
  onDecide: (change: string, decision: Decision) => void;
  onReset: () => void;
}) {
  const { writing } = useMessages();
  const { suggestions } = useEditorMessages();
  const open = parseSuggestions(writing.edits.lines)
    .flat()
    .filter((part) => 'change' in part)
    .filter(({ change }) => !decisions[change]);
  return (
    <div className="edits-list">
      {open.map(({ change, from, to }) => (
        <div key={change} data-flip={`row-${change}`} data-row={change}>
          <span className="edits-change">
            <del>{from.trim()}</del>
            {to ? <ins>{to}</ins> : null}
          </span>
          <Button
            size="sm"
            variant="secondary"
            data-pressed-demo={pressed === change || undefined}
            aria-label={`${suggestions.accept}: ${from.trim()}`}
            onPress={() => onDecide(change, 'accept')}
          >
            {suggestions.accept}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`${suggestions.reject}: ${from.trim()}`}
            onPress={() => onDecide(change, 'reject')}
          >
            {suggestions.reject}
          </Button>
        </div>
      ))}
      {open.length === 0 ? (
        <div data-flip="reset">
          <Button size="sm" variant="ghost" onPress={onReset}>
            {writing.reset}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function EditsScene() {
  const { writing } = useMessages();
  const board = useRef<HTMLDivElement>(null);
  const [decisions, setDecisions] = useState<Decisions>({});
  const [pressed, setPressed] = useState<string | null>(null);
  const decide = (change: string, decision: Decision) =>
    leaveThenFlip(
      board.current,
      `[data-leaves="${change}-${decision}"], [data-row="${change}"]`,
      () => setDecisions((current) => ({ ...current, [change]: decision }))
    );
  const reset = () => flip(board.current, () => setDecisions({}));
  const script: Script = async ({ wait }) => {
    await wait(1500);
    for (const change of ['1', '2', '3']) {
      setPressed(change);
      await wait(170);
      setPressed(null);
      await decide(change, 'accept');
      await wait(1150);
    }
    await wait(1700);
    reset();
    await wait(500);
  };
  const stage = useStage(script);
  return (
    <Scene
      stage={stage}
      label={writing.edits.label}
      href="/examples/ai-diff"
      className="scene-edits"
    >
      <div ref={board} className="edits-board">
        <Draft decisions={decisions} />
        <Pending
          decisions={decisions}
          pressed={pressed}
          onDecide={(change, decision) => {
            stage.takeOver();
            void decide(change, decision);
          }}
          onReset={() => {
            stage.takeOver();
            reset();
          }}
        />
      </div>
    </Scene>
  );
}
