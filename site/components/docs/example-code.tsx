/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { useMessages } from '../../i18n/provider.tsx';
import type { ExampleCode as ExampleCodeSource } from '../../lib/example-types.ts';
import { CopyButton } from '../copy-button.tsx';
import { HighlightedCode } from './highlighted-code.tsx';

export function ExampleCode({
  source,
  fileName,
}: {
  source: ExampleCodeSource;
  fileName?: string;
}) {
  const t = useMessages();
  return (
    <div className="docs-example-source">
      {fileName ? (
        <div className="docs-example-file">
          <span>{fileName}</span>
          <CopyButton
            value={source.code}
            action="copy-code"
            label={t.actions.copyCode}
            isIconOnly
          />
        </div>
      ) : (
        <CopyButton
          value={source.code}
          action="copy-code"
          label={t.actions.copyCode}
          isIconOnly
          className="docs-code-copy docs-example-copy"
        />
      )}
      <div className="docs-source-code docs-example-code">
        <HighlightedCode lines={source.lines} />
      </div>
    </div>
  );
}
