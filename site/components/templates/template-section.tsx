import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import {
  type ComponentType,
  lazy,
  Suspense,
  useCallback,
  useState,
} from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { mountNearby } from '../../lib/mount-queue.ts';
import type { TemplateGroupId, TemplateId } from '../../lib/template-groups.ts';
import { templateSize } from '../../lib/template-size.ts';
import { TemplateActions } from './template-actions.tsx';

const comments = () => import('./comment-stages.tsx');
const issues = () => import('./issue-stages.tsx');
const changelog = () => import('./changelog-stages.tsx');
const emails = () => import('./email-stages.tsx');

const stages: Record<TemplateId, ComponentType> = {
  'chat-input': lazy(async () => {
    const { ChatAssistant } = await import('./chat-assistant.tsx');
    return { default: ChatAssistant };
  }),
  'chat-input-line': lazy(async () => {
    const { ChatSupport } = await import('./chat-support.tsx');
    return { default: ChatSupport };
  }),
  'chat-input-channel': lazy(async () => {
    const { ChatChannel } = await import('./chat-channel.tsx');
    return { default: ChatChannel };
  }),
  'comment-box': lazy(async () => ({
    default: (await comments()).CommentDiscussion,
  })),
  'comment-thread': lazy(async () => ({
    default: (await comments()).CommentMargin,
  })),
  'comment-plain': lazy(async () => ({
    default: (await comments()).CommentArticle,
  })),
  'issue-page': lazy(async () => ({
    default: (await issues()).IssueStagePage,
  })),
  'issue-form': lazy(async () => ({
    default: (await issues()).IssueStageForm,
  })),
  'issue-quick': lazy(async () => ({
    default: (await issues()).IssueStageQuick,
  })),
  'changelog-timeline': lazy(async () => ({
    default: (await changelog()).ChangelogStageTimeline,
  })),
  'changelog-versions': lazy(async () => ({
    default: (await changelog()).ChangelogStageVersions,
  })),
  'changelog-list': lazy(async () => ({
    default: (await changelog()).ChangelogStageList,
  })),
  'email-reply': lazy(async () => ({
    default: (await emails()).EmailStageReply,
  })),
  'email-letter': lazy(async () => ({
    default: (await emails()).EmailStageLetter,
  })),
  'email-split': lazy(async () => ({
    default: (await emails()).EmailStageSplit,
  })),
};

/** True once the element is near the screen. What somebody wrote stays. */
function useSeen() {
  const [isSeen, setSeen] = useState(false);
  const ref = useCallback(
    (element: HTMLElement | null) =>
      element
        ? mountNearby(element, { setMounted: setSeen, isUsed: () => true })
        : undefined,
    []
  );
  return { isSeen, ref };
}

/** One template on a screen of its own, with its looks to switch between. */
export function TemplateSection({
  id,
  looks,
}: {
  id: TemplateGroupId;
  looks: readonly TemplateId[];
}) {
  const { templateStyles: t } = useMessages();
  const { isSeen, ref } = useSeen();
  const [look, setLook] = useState(looks[0]);
  const Stage = stages[look];
  return (
    <section ref={ref} className="template-section" aria-labelledby={id}>
      <div className="template-head">
        <h2 id={id} className="landing-title">
          {t.groups[id]}
        </h2>
        <ToggleButtonGroup
          disallowEmptySelection
          aria-label={`${t.groups[id]}: ${t.looks}`}
          selectionMode="single"
          selectedKeys={[look]}
          onSelectionChange={(keys) => {
            const next = looks.find((name) => keys.has(name));
            if (next) setLook(next);
          }}
        >
          {looks.map((name, index) => (
            <ToggleButton key={name} id={name}>
              {index > 0 ? <ToggleButtonGroup.Separator /> : null}
              {t.names[name]}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </div>
      <div className="style-card" data-group={id} data-template={look}>
        <div className="template-stage">
          {isSeen ? (
            <Suspense>
              <Stage key={look} />
            </Suspense>
          ) : null}
        </div>
        <div className="style-foot">
          <div className="min-w-0">
            <p>{t.names[look]}</p>
            <p className="template-size">
              {templateSize(look, t).replace(/ (?=\d|KB)/g, '\u00a0')}
            </p>
          </div>
          <TemplateActions id={look} />
        </div>
      </div>
    </section>
  );
}
