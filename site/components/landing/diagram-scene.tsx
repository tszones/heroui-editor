import { useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { Scene } from './scene.tsx';
import { type Script, useReducedMotion, useStage } from './stage.ts';

interface DiagramState {
  word: string;
  drawn: string;
  editing: boolean;
}

async function retype(
  wait: (ms: number) => Promise<void>,
  set: (update: (state: DiagramState) => DiagramState) => void,
  from: string,
  to: string
) {
  set((state) => ({ ...state, editing: true }));
  await wait(500);
  for (let length = from.length - 1; length >= 0; length -= 1) {
    set((state) => ({ ...state, word: from.slice(0, length) }));
    await wait(70);
  }
  for (let length = 1; length <= to.length; length += 1) {
    await wait(105);
    set((state) => ({ ...state, word: to.slice(0, length) }));
  }
  // The editor redraws a diagram once typing settles.
  await wait(350);
  set(() => ({ word: to, drawn: to, editing: false }));
}

function Arrow() {
  return (
    <svg viewBox="0 0 40 12" className="diagram-arrow" aria-hidden="true">
      <path d="M0 6H38M33 1.5 38 6 33 10.5" />
    </svg>
  );
}

export function DiagramScene() {
  const { diagram } = useMessages().writing;
  const [first, second, third] = diagram.nodes;
  const reduced = useReducedMotion();
  const [playing, setState] = useState<DiagramState>({
    word: second,
    drawn: second,
    editing: false,
  });
  const script: Script = async ({ wait }) => {
    await wait(1800);
    await retype(wait, setState, second, diagram.typed);
    await wait(2600);
    await retype(wait, setState, diagram.typed, second);
    await wait(1200);
  };
  const stage = useStage(script);
  const state = reduced
    ? { word: diagram.typed, drawn: diagram.typed, editing: false }
    : playing;
  return (
    <Scene
      stage={stage}
      label={diagram.label}
      href="/examples/mermaid"
      className="scene-diagram"
    >
      <div aria-hidden="true">
        <pre className="diagram-source">
          {`flowchart LR\n  A[${first}] --> B[`}
          <span data-editing={state.editing || undefined}>
            {state.word}
            {state.editing ? <span className="caret" /> : null}
          </span>
          {`]\n  B --> C[${third}]`}
        </pre>
        <div className="diagram">
          <span>{first}</span>
          <Arrow />
          <span key={state.drawn} className="diagram-node-new">
            {state.drawn}
          </span>
          <Arrow />
          <span>{third}</span>
        </div>
      </div>
    </Scene>
  );
}
