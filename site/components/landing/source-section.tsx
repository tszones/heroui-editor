import snippets from 'virtual:landing-code';
import { ToggleButton, Toolbar } from '@heroui/react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bold,
  Code,
  Highlighter,
  Italic,
  Strikethrough,
  Underline,
} from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { Button, ToggleButton as LineToggle } from 'react-aria-components';
import { Link } from 'wouter';
import { useEditorMessages } from '../../../src/editor-messages.tsx';
import { formatMessage, useMessages } from '../../i18n/provider.tsx';
import { type LandingFormat, landingFormats } from '../../lib/landing-code.ts';
import { type Entry, useFormatSource } from './format-source.ts';
import { useStage } from './stage.ts';
import { StageToggle } from './stage-toggle.tsx';

const icons: Record<LandingFormat, typeof Bold> = {
  bold: Bold,
  italic: Italic,
  underline: Underline,
  code: Code,
  strikethrough: Strikethrough,
  highlight: Highlighter,
};

function CodeLine({ index }: { index: number }) {
  const line = snippets.formats.lines[index];
  return (
    <span className="shiki">
      {line?.tokens.map((token) => (
        <span
          key={token.offset}
          style={
            {
              '--shiki-light': token.light,
              '--shiki-dark': token.dark,
            } as CSSProperties
          }
        >
          {token.content}
        </span>
      ))}
    </span>
  );
}

function FormatLine({
  entry,
  flash,
  onToggle,
  onMove,
}: {
  entry: Entry;
  flash: boolean;
  onToggle: () => void;
  onMove: (step: number) => void;
}) {
  const { source } = useMessages();
  const name = useEditorMessages().formats[entry.format];
  const index = landingFormats.findIndex(
    ({ format }) => format === entry.format
  );
  return (
    <div
      className="source-line"
      data-flip={`line-${entry.format}`}
      data-flash={flash || undefined}
    >
      <LineToggle
        className="source-line-toggle"
        isSelected={entry.on}
        onChange={onToggle}
      >
        <span className="sr-only">
          {formatMessage(source.toggle, { name })}{' '}
        </span>
        {entry.on ? (
          <CodeLine index={index + 2} />
        ) : (
          <span>{`  // ${landingFormats[index]?.code}`}</span>
        )}
      </LineToggle>
      <Button
        className="source-line-move"
        aria-label={formatMessage(source.moveUp, { name })}
        onPress={() => onMove(-1)}
      >
        <ArrowUp aria-hidden="true" />
      </Button>
      <Button
        className="source-line-move"
        aria-label={formatMessage(source.moveDown, { name })}
        onPress={() => onMove(1)}
      >
        <ArrowDown aria-hidden="true" />
      </Button>
    </div>
  );
}

function LiveToolbar({ entries }: { entries: Entry[] }) {
  const { source } = useMessages();
  const messages = useEditorMessages();
  const [pressed, setPressed] = useState<LandingFormat[]>([]);
  const shown = entries.filter(({ on }) => on);
  const active = shown.filter(({ format }) => pressed.includes(format));
  return (
    <div className="source-preview">
      <Toolbar
        aria-label={messages.commands.formatting}
        className="source-toolbar"
      >
        {shown.map(({ format }) => {
          const Icon = icons[format];
          return (
            <span key={format} data-flip={`tool-${format}`} data-tool={format}>
              <ToggleButton
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label={messages.formats[format]}
                isSelected={pressed.includes(format)}
                onChange={(on) =>
                  setPressed((current) =>
                    on
                      ? [...current, format]
                      : current.filter((other) => other !== format)
                  )
                }
              >
                <Icon aria-hidden="true" className="size-4" />
              </ToggleButton>
            </span>
          );
        })}
      </Toolbar>
      <p>
        <span data-formats={active.map(({ format }) => format).join(' ')}>
          {source.sample}
        </span>
      </p>
    </div>
  );
}

export function SourceSection() {
  const { source } = useMessages();
  const { board, entries, flash, set, move, script } = useFormatSource();
  const stage = useStage(script);
  return (
    <section className="landing-section source" aria-labelledby="source-title">
      <div>
        <h2 id="source-title" className="landing-title">
          {source.titleLine1} <span>{source.titleLine2}</span>
        </h2>
        <Link href="/docs/source-registry" className="landing-link">
          {source.linkLabel}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <div ref={stage.ref} className="source-panel">
        <div ref={board}>
          <LiveToolbar entries={entries} />
          <div className="source-code">
            <p className="source-file">
              {source.fileName}
              <StageToggle stage={stage} />
            </p>
            <div className="source-static source-comment">
              <CodeLine index={0} />
            </div>
            <div className="source-static">
              <CodeLine index={1} />
            </div>
            {entries.map((entry) => (
              <FormatLine
                key={entry.format}
                entry={entry}
                flash={flash === entry.format}
                onToggle={() => {
                  stage.takeOver();
                  set(entry.format, !entry.on);
                }}
                onMove={(step) => {
                  stage.takeOver();
                  move(entry.format, step);
                }}
              />
            ))}
            <div className="source-static">
              <CodeLine index={landingFormats.length + 2} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
