import { useI18n } from '../../i18n/provider.tsx';
import {
  generatePlaygroundCode,
  generatePlaygroundJson,
} from '../../lib/playground-code.ts';
import {
  type PlaygroundConfig,
  shareUrlFor,
} from '../../lib/playground-config.ts';
import { CopyButton } from '../copy-button.tsx';
import { InlineText } from '../inline-text.tsx';

function ExportBlock({
  label,
  note,
  copyLabel,
  value,
}: {
  label: string;
  note: string;
  copyLabel: string;
  value: string;
}) {
  return (
    <div className="playground-export-block">
      <div className="playground-export-head">
        <h3>{label}</h3>
        <CopyButton value={value} label={copyLabel} />
      </div>
      <p className="playground-export-note">{note}</p>
      <pre className="playground-code">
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
  const { t } = useI18n();
  const json = generatePlaygroundJson(config);
  const code = generatePlaygroundCode(config);
  const shareUrl =
    typeof window === 'undefined'
      ? ''
      : shareUrlFor(config, window.location.href);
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
      <p className="playground-export-note">{t.playground.shareNote}</p>
      <div className="playground-export-grid">
        <ExportBlock
          label={t.playground.configLabel}
          note={t.playground.configNote}
          copyLabel={t.playground.copyConfig}
          value={json}
        />
        <ExportBlock
          label={t.playground.codeLabel}
          note={t.playground.codeNote}
          copyLabel={t.playground.copyCode}
          value={code}
        />
      </div>
    </section>
  );
}
