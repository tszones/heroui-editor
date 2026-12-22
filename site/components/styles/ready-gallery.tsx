import { Editor } from 'heroui-editor';
import { useMessages } from '../../i18n/provider.tsx';
import { readyCards, readyUsage } from '../../lib/ready-blocks.ts';
import { installCommand } from '../../lib/registry-catalog.ts';
import { PUBLIC_SITE_ORIGIN } from '../../lib/site-origin.ts';
import { buttons } from '../../registry/block-buttons.tsx';
import { faq } from '../../registry/block-faq.tsx';
import { steps } from '../../registry/block-steps.tsx';
import { timeline } from '../../registry/block-timeline.tsx';
import { WithoutScript } from '../without-script.tsx';
import { readyArticle, readySample } from './ready-samples.ts';
import { StyleActions } from './style-actions.tsx';
import { StageFrame } from './style-stage.tsx';
import { useNearScreen } from './use-near-screen.ts';

const extensions = [buttons, steps, timeline, faq];

function ReadyStage({
  content,
  isArticle = false,
}: {
  content: string;
  isArticle?: boolean;
}) {
  const { componentStyles: t } = useMessages();
  return (
    <StageFrame>
      {() => (
        <Editor
          aria-label={t.editorLabel}
          blockHandle={isArticle}
          canvas="transparent"
          className="style-editor"
          contentClassName="style-document"
          extensions={extensions}
          defaultValue={content}
          toolbar={isArticle ? undefined : false}
        />
      )}
    </StageFrame>
  );
}

function ReadyCard({ id, block, look }: (typeof readyCards)[number]) {
  const { ready } = useMessages().componentStyles;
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
        <ReadyStage content={readySample(block, look, ready.samples)} />
      ) : (
        <StageFrame />
      )}
      <div className="style-foot">
        <h3>{ready.names[id]}</h3>
        <StyleActions
          file={block}
          name={ready.names[id]}
          usage={readyUsage(block)}
        />
      </div>
      <WithoutScript
        text={ready.names[id]}
        code={installCommand(block, PUBLIC_SITE_ORIGIN)}
      />
    </article>
  );
}

function ReadyArticle() {
  const { ready } = useMessages().componentStyles;
  const { isMounted, keep, ref } = useNearScreen();
  return (
    <article
      ref={ref}
      className="style-card"
      data-style="ready-article"
      onKeyDownCapture={keep}
      onPointerDownCapture={keep}
    >
      {isMounted ? (
        <ReadyStage isArticle content={readyArticle(ready.samples)} />
      ) : (
        <StageFrame />
      )}
      <div className="style-foot">
        <h3>{ready.article}</h3>
      </div>
    </article>
  );
}

/** Complete blocks to copy, each in every look, and a text that uses them. */
export function ReadyGallery() {
  const { ready } = useMessages().componentStyles;
  return (
    <section className="landing-section" aria-labelledby="blocks">
      <h2 id="blocks" className="landing-title">
        {ready.group}
      </h2>
      <div className="style-grid" data-group="blocks" data-blocks>
        {readyCards.map((card) => (
          <ReadyCard key={card.id} {...card} />
        ))}
        <ReadyArticle />
      </div>
    </section>
  );
}
