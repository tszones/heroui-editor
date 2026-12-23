import { Button, Tabs, Tooltip } from '@heroui/react';
import { Check, Code, Copy, Moon, Share2, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { presetLabel } from '../../lib/theme.ts';
import { useCopyFeedback } from '../copy-button.tsx';
import { TabListContainer } from '../tab-list-container.tsx';
import { chooseMode } from './choose-theme.ts';
import { useSelectedTheme } from './use-theme.ts';

export const sceneIds = ['document', 'review', 'components'] as const;
export type SceneId = (typeof sceneIds)[number];

export function IconButton({
  label,
  children,
  isDisabled,
  onPress,
}: {
  label: string;
  children: ReactNode;
  isDisabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Tooltip delay={500}>
      <Button
        isIconOnly
        variant="ghost"
        className="studio-icon"
        aria-label={label}
        isDisabled={isDisabled}
        onPress={onPress}
      >
        {children}
      </Button>
      <Tooltip.Content placement="top">{label}</Tooltip.Content>
    </Tooltip>
  );
}

function ModeSwitch() {
  const t = useMessages();
  const { resolved } = useSelectedTheme();
  return (
    // biome-ignore lint/a11y/useSemanticElements: Two buttons that act at once, not form fields.
    <div
      className="mode-switch"
      role="group"
      aria-label={t.theme.legendAppearance}
    >
      {(['light', 'dark'] as const).map((mode) => {
        const Icon = mode === 'light' ? Sun : Moon;
        return (
          <Button
            key={mode}
            isIconOnly
            variant="ghost"
            aria-label={t.theme.modes[mode]}
            aria-pressed={resolved === mode}
            onPress={(event) => void chooseMode(mode, event)}
          >
            <Icon aria-hidden="true" />
          </Button>
        );
      })}
    </div>
  );
}

function ShareButton({ link }: { link: () => string }) {
  const { themes: t } = useMessages();
  const { feedback, copy } = useCopyFeedback(() =>
    navigator.clipboard.writeText(link())
  );
  const messages = {
    idle: t.share,
    copied: t.linkCopied,
    failed: t.copyFailed,
  };
  return (
    <>
      <IconButton label={messages[feedback]} onPress={copy}>
        {feedback === 'copied' ? (
          <Check aria-hidden="true" />
        ) : (
          <Share2 aria-hidden="true" />
        )}
      </IconButton>
      <output className="sr-only">
        {feedback === 'idle' ? null : messages[feedback]}
      </output>
    </>
  );
}

export function StageBar({
  css,
  link,
  edited,
  onOpenPanel,
}: {
  css: () => string;
  link: () => string;
  edited: boolean;
  onOpenPanel: () => void;
}) {
  const t = useMessages();
  const { preset } = useSelectedTheme();
  const { feedback, copy } = useCopyFeedback(() =>
    navigator.clipboard.writeText(css())
  );
  const copied = feedback === 'copied';
  return (
    <div className="stage-bar">
      <h2 className="sr-only">{t.themes.nav}</h2>
      <p className="stage-name">
        {t.theme.presets[preset as keyof typeof t.theme.presets] ??
          presetLabel(preset)}
        {edited ? <small>{t.themes.edited}</small> : null}
      </p>
      <TabListContainer className="stage-tabs">
        <Tabs.List aria-label={t.themes.scene}>
          {sceneIds.map((id) => (
            <Tabs.Tab key={id} id={id}>
              {t.themes.scenes[id]}
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </TabListContainer>
      <div className="stage-side">
        <div className="stage-tools">
          <ShareButton link={link} />
          <IconButton label={t.themes.panel} onPress={onOpenPanel}>
            <Code aria-hidden="true" />
          </IconButton>
        </div>
        <div className="stage-main">
          <ModeSwitch />
          <Button variant="primary" className="copy-css" onPress={copy}>
            {copied ? (
              <Check aria-hidden="true" />
            ) : (
              <Copy aria-hidden="true" />
            )}
            {copied
              ? t.actions.copied
              : feedback === 'failed'
                ? t.actions.copyFailed
                : t.themes.copyCss}
          </Button>
        </div>
      </div>
    </div>
  );
}
