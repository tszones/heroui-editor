import { Editor } from 'heroui-editor';
import type { ReactNode } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { inlineCards, inlineUsage } from '../../lib/inline-chips.ts';
import { installCommand } from '../../lib/registry-catalog.ts';
import { PUBLIC_SITE_ORIGIN } from '../../lib/site-origin.ts';
import { date } from '../../registry/inline-date.tsx';
import { progress } from '../../registry/inline-progress.tsx';
import { rating } from '../../registry/inline-rating.tsx';
import { status } from '../../registry/inline-status.tsx';
import { WithoutScript } from '../without-script.tsx';
import { inlineArticle, inlineSample } from './inline-samples.ts';
import { StyleActions } from './style-actions.tsx';
import { StageFrame } from './style-stage.tsx';
import { useNearScreen } from './use-near-screen.ts';

const extensions = [status, date, progress, rating];

/** The editor starts when the card is near, so its dates count from today. */
function InlineCard({
  id,
  content,
  isArticle = false,
  children,
}: {
  id: string;
  content: () => string;
  isArticle?: boolean;
  children: ReactNode;
}) {
  const { componentStyles: t } = useMessages();
  const { isMounted, keep, ref } = useNearScreen();
  return (
    <article
      ref={ref}
      className="style-card"
      data-style={id}
      onKeyDownCapture={keep}
      onPointerDownCapture={keep}
    >
      {isMounted ? (
        <StageFrame>
          {() => (
            <Editor
              aria-label={t.editorLabel}
              blockHandle={isArticle}
              canvas="transparent"
              className="style-editor"
              contentClassName="style-document"
              extensions={extensions}
              defaultValue={content()}
              toolbar={isArticle ? undefined : false}
            />
          )}
        </StageFrame>
      ) : (
        <StageFrame />
      )}
      {children}
    </article>
  );
}

/** What stands in a sentence, in every look, and a text that uses them. */
export function InlineGallery() {
  const { inline } = useMessages().componentStyles;
  return (
    <section className="landing-section" aria-labelledby="inline">
      <h2 id="inline" className="landing-title">
        {inline.group}
      </h2>
      <div className="style-grid" data-group="inline" data-blocks>
        {inlineCards.map(({ id, chip, look }) => (
          <InlineCard
            key={id}
            id={id}
            content={() => inlineSample(chip, look, inline.samples)}
          >
            <div className="style-foot">
              <h3>{inline.names[id]}</h3>
              <StyleActions
                file={chip}
                name={inline.names[id]}
                usage={inlineUsage(chip)}
                look={look}
              />
            </div>
            <WithoutScript
              text={inline.names[id]}
              code={installCommand(chip, PUBLIC_SITE_ORIGIN)}
            />
          </InlineCard>
        ))}
        <InlineCard
          id="inline-article"
          isArticle
          content={() => inlineArticle(inline.samples)}
        >
          <div className="style-foot">
            <h3>{inline.article}</h3>
          </div>
        </InlineCard>
      </div>
    </section>
  );
}
