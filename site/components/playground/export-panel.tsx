import { useSyncExternalStore } from 'react';
import { localizePath } from '../../i18n/config.ts';
import { useI18n } from '../../i18n/provider.tsx';
import {
  generatePlaygroundCode,
  generatePlaygroundJson,
} from '../../lib/playground-code.ts';
import {
  type PlaygroundConfig,
  shareUrlFor,
} from '../../lib/playground-config.ts';
import { PUBLIC_SITE_ORIGIN } from '../../lib/site-origin.ts';
import { CopyButton } from '../copy-button.tsx';
import { InlineText } from '../inline-text.tsx';

function ExportBlock({
  label,
  copyLabel,
  value,
}: {
  label: string;
  copyLabel: string;
  value: string;
}) {
  return (
    <div className="playground-export-block">
      <div className="playground-export-head">
        <h3>{label}</h3>
        <CopyButton value={value} label={copyLabel} action="copy-code" />
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: A fieldset cannot hold preformatted code. */}
      <pre
        className="playground-code"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: The keyboard has to reach long lines.
        tabIndex={0}
        role="group"
        aria-label={label}
      >
        <code>{value.trimEnd()}</code>
      </pre>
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
  const code = generatePlaygroundCode(config);
  const shareUrl = shareUrlFor(config, pageUrl);
  return (
    <section
      className="playground-export"
      aria-labelledby="playground-export-title"
    >
      <div className="playground-section-head">
        <h2 id="playground-export-title">{t.playground.exportTitle}</h2>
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
        <ExportBlock
          label={t.playground.configLabel}
          copyLabel={t.playground.copyConfig}
          value={json}
        />
        <ExportBlock
          label={t.playground.codeLabel}
          copyLabel={t.playground.copyCode}
          value={code}
        />
      </div>
    </section>
  );
}
