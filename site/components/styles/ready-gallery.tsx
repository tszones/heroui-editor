import { Editor } from 'heroui-editor';
import { useMessages } from '../../i18n/provider.tsx';
import { readyCards, readyUsage } from '../../lib/ready-blocks.ts';
import { installCommand } from '../../lib/registry-catalog.ts';
import { PUBLIC_SITE_ORIGIN } from '../../lib/site-origin.ts';
import { audio } from '../../registry/block-audio.tsx';
import { buttons } from '../../registry/block-buttons.tsx';
import { chart } from '../../registry/block-chart.tsx';
import { contents } from '../../registry/block-contents.tsx';
import { faq } from '../../registry/block-faq.tsx';
import { gallery } from '../../registry/block-gallery.tsx';
import { people } from '../../registry/block-people.tsx';
import { prosCons } from '../../registry/block-pros-cons.tsx';
import { stats } from '../../registry/block-stats.tsx';
import { steps } from '../../registry/block-steps.tsx';
import { timeline } from '../../registry/block-timeline.tsx';
import { WithoutScript } from '../without-script.tsx';
import { demoUpload } from './demo-upload.ts';
import { readyArticle, readySample } from './ready-samples.ts';
import { StyleActions } from './style-actions.tsx';
import { StageFrame } from './style-stage.tsx';
import { useNearScreen } from './use-near-screen.ts';

const extensions = [
  buttons,
  contents,
  steps,
  timeline,
  faq,
  gallery,
  chart,
  stats,
  prosCons,
  people,
  audio,
];

function ReadyStage({
  content,
  isArticle = false,
  isRead = false,
}: {
  content: string;
  isArticle?: boolean;
  /** As readers see it, for a look that writers see differently. */
  isRead?: boolean;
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
          readOnly={isRead}
          toolbar={isArticle ? undefined : false}
          uploadImage={demoUpload}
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
        <ReadyStage
          isRead={look === 'compare'}
          content={readySample(block, look, ready.samples)}
        />
      ) : (
        <StageFrame />
      )}
      <div className="style-foot">
        <h3>{ready.names[id]}</h3>
        <StyleActions
          file={block}
          name={ready.names[id]}
          usage={readyUsage(block)}
          look={look}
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
