import { lazy, Suspense, useSyncExternalStore } from 'react';
import { localizePath } from '../../i18n/config.ts';
import { useI18n } from '../../i18n/provider.tsx';
import { shownStyles } from '../../lib/builder-styles.ts';
import {
  generatePlaygroundCode,
  generatePlaygroundJson,
} from '../../lib/playground-code.ts';
import {
  type PlaygroundConfig,
  shareUrlFor,
} from '../../lib/playground-config.ts';
import { installCommand } from '../../lib/registry-catalog.ts';
import { PUBLIC_SITE_ORIGIN } from '../../lib/site-origin.ts';
import { CommandLine } from '../command-line.tsx';
import { CopyButton } from '../copy-button.tsx';
import { InlineText } from '../inline-text.tsx';
import {
  type LoadProject,
  ProjectButton,
} from '../project/project-buttons.tsx';
import { EditorSize, spoken, useTheme } from './builder-fields.tsx';
import { useStyles } from './builder-style-modules.ts';
import { ExportBlock } from './export-block.tsx';

const ThemeCode = lazy(() => import('./theme-code.tsx'));

function useCode(config: PlaygroundConfig) {
  const { locale, t } = useI18n();
  const styles = useStyles(config.styles);
  const names = Object.fromEntries(
    [...styles].map(([id, { name }]) => [id, name])
  );
  return generatePlaygroundCode(spoken(config, locale), t.playground, names);
}

const projectOf =
  (config: PlaygroundConfig): LoadProject =>
  async (page, isPrivate) => {
    const source = await import('../project/project-source.ts');
    return source.playgroundProject(
      spoken(config, page.locale),
      page,
      isPrivate
    );
  };

export function CopyCode({ config }: { config: PlaygroundConfig }) {
  const { t } = useI18n();
  return (
    <div className="-mx-2 flex flex-wrap items-center">
      <CopyButton
        value={useCode(config)}
        label={t.playground.copyCode}
        action="copy-code"
      />
      <ProjectButton action="open" load={projectOf(config)} />
    </div>
  );
}

/** Copied styles are files in the project; this puts them there. */
function InstallStyles({ config }: { config: PlaygroundConfig }) {
  const { setup } = useI18n().t.componentStyles;
  const styles = config.kind === 'full' ? shownStyles(config) : [];
  if (styles.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <CommandLine command={installCommand(styles, PUBLIC_SITE_ORIGIN)} />
      <p className="playground-npm-note">
        <InlineText text={setup} />
      </p>
    </div>
  );
}

export function PlaygroundExportPanel({
  config,
}: {
  config: PlaygroundConfig;
}) {
  const { locale, t } = useI18n();
  const pageUrl = useSyncExternalStore(
    () => () => undefined,
    () => window.location.href,
    () => PUBLIC_SITE_ORIGIN + localizePath(locale, '/playground')
  );
  const json = generatePlaygroundJson(config);
  const code = useCode(config);
  const { preset } = useTheme();
  const shareUrl = shareUrlFor(config, pageUrl, preset);
  return (
    <section
      className="playground-export"
      aria-labelledby="playground-export-title"
    >
      <div className="playground-section-head">
        <h2 id="playground-export-title">{t.playground.exportTitle}</h2>
        <EditorSize config={config} />
        <p className="playground-npm-note">
          <InlineText text={t.playground.npmNotice} />
        </p>
      </div>
      <div className="playground-share-row">
        <CopyButton
          value={shareUrl}
          label={t.playground.copyShareUrl}
          className="playground-share-copy"
        />
        <code className="playground-share-url" title={shareUrl}>
          {shareUrl}
        </code>
      </div>
      <div className="playground-export-grid">
        <InstallStyles config={config} />
        <ExportBlock
          label={t.playground.codeLabel}
          copyLabel={t.playground.copyCode}
          value={code}
        >
          <ProjectButton action="open" load={projectOf(config)} />
          <ProjectButton action="download" load={projectOf(config)} />
        </ExportBlock>
        {preset === 'default' ? null : (
          <Suspense>
            <ThemeCode preset={preset}>
              {(css) => (
                <ExportBlock
                  label="CSS"
                  copyLabel={t.playground.copyCss}
                  value={css}
                />
              )}
            </ThemeCode>
          </Suspense>
        )}
        <ExportBlock
          label={t.playground.configLabel}
          copyLabel={t.playground.copyConfig}
          value={json}
        />
      </div>
    </section>
  );
}
