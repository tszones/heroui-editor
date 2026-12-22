import { Button, buttonVariants } from '@heroui/react';
import {
  Bold,
  Check,
  Code,
  Heading1,
  Highlighter,
  Italic,
  Link2,
  List,
  ListChecks,
  Quote,
  Redo2,
  Table2,
  Underline,
  Undo2,
} from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { Button as CardButton } from 'react-aria-components';
import { Link } from 'wouter';
import { useMessages } from '../../i18n/provider.tsx';
import { proPrice } from '../../lib/block-catalog.ts';
import { PurchaseButton } from '../purchase-button.tsx';
import { Scene } from './scene.tsx';
import { type Script, useStage } from './stage.ts';

function FlashcardScene() {
  const { pro, blockMeta, blockPreviews } = useMessages();
  const { Front, Back } = blockPreviews.flashcard.sides;
  const [flipped, setFlipped] = useState(false);
  const script: Script = async ({ wait }) => {
    await wait(1400);
    setFlipped(true);
  };
  const stage = useStage(script, false);
  return (
    <Scene
      stage={{ ...stage, running: false }}
      label={blockMeta.flashcards.title}
      href="/blocks/flashcards"
      className="scene-card"
    >
      <CardButton
        className="flashcard"
        data-flipped={flipped || undefined}
        onPress={() => {
          stage.takeOver();
          setFlipped(!flipped);
        }}
      >
        <span className="flashcard-inner" aria-hidden="true">
          <span>{Front.text}</span>
          <span>{Back.text}</span>
        </span>
        <span className="sr-only">
          {flipped ? Back.text : Front.text} {pro.flip}
        </span>
      </CardButton>
    </Scene>
  );
}

const workspaceTools = [
  Heading1,
  Bold,
  Italic,
  Underline,
  Code,
  Highlighter,
  Link2,
  List,
  ListChecks,
  Quote,
  Table2,
  Undo2,
  Redo2,
];

/** Draws the preview template's own seed, so the picture matches the block. */
function Notes({ seed }: { seed: string }) {
  return (
    <div className="workspace-notes">
      {seed
        .split('\n')
        .filter(Boolean)
        .map((line) => {
          const [, mark = '', text = line] =
            /^(#{1,2}|- \[[ x]\]) (.*)$/.exec(line) ?? [];
          if (mark.startsWith('-'))
            return (
              <p
                key={line}
                className="workspace-check"
                data-done={mark.includes('x') || undefined}
              >
                <i>{mark.includes('x') ? <Check strokeWidth={3} /> : null}</i>
                {text}
              </p>
            );
          return (
            <p key={line} data-level={mark.length || undefined}>
              {text}
            </p>
          );
        })}
    </div>
  );
}

function WorkspaceScene() {
  const { blockMeta, blockPreviews } = useMessages();
  const copy = blockPreviews.workspace;
  const [full, setFull] = useState(false);
  const script: Script = async ({ wait }) => {
    await wait(2200);
    setFull(true);
  };
  const stage = useStage(script, false);
  return (
    <Scene
      stage={{ ...stage, running: false }}
      label={blockMeta.workspace.title}
      href="/blocks/workspace"
      className="scene-workspace"
    >
      <fieldset className="workspace-modes" aria-label={copy.layoutLabel}>
        {[false, true].map((mode) => (
          <Button
            key={String(mode)}
            size="sm"
            aria-pressed={full === mode}
            variant={full === mode ? 'secondary' : 'ghost'}
            onPress={() => {
              stage.takeOver();
              setFull(mode);
            }}
          >
            {mode ? copy.fullToolbar : copy.focus}
          </Button>
        ))}
      </fieldset>
      <div
        className="workspace"
        data-full={full || undefined}
        aria-hidden="true"
      >
        <div className="workspace-tools">
          {workspaceTools.map((Icon, index) => (
            <i
              key={Icon.displayName}
              style={{ '--index': index } as CSSProperties}
            >
              <Icon />
            </i>
          ))}
        </div>
        <Notes seed={copy.seed} />
      </div>
    </Scene>
  );
}

export function ProSection() {
  const { pro } = useMessages();
  return (
    <section
      id="blocks-pro"
      className="landing-section"
      aria-labelledby="pro-title"
    >
      <h2 id="pro-title" className="landing-title">
        {pro.title} <span>{pro.titleAfter}</span>
      </h2>
      <div className="pro-grid">
        <FlashcardScene />
        <WorkspaceScene />
      </div>
      <div className="pro-buy">
        <p>
          <strong>{proPrice}</strong> {pro.priceNote}
        </p>
        <Link href="/pricing" className="landing-link">
          {pro.details}
        </Link>
        <div>
          <Link
            href="/blocks/flashcards"
            className={buttonVariants({ size: 'lg', variant: 'secondary' })}
          >
            {pro.preview}
          </Link>
          <PurchaseButton size="lg" />
        </div>
      </div>
    </section>
  );
}
