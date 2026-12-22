import { useMessages } from '../../i18n/provider.tsx';
import type { StyleId } from '../../lib/component-styles.ts';
import { installCommand } from '../../lib/registry-catalog.ts';
import { CopyButton } from '../copy-button.tsx';
import { StyleCodeButton } from './style-code.tsx';

export function StyleActions({ id }: { id: StyleId }) {
  const { componentStyles: t } = useMessages();
  return (
    <div className="style-actions">
      <StyleCodeButton id={id} />
      <CopyButton
        value={() => installCommand(id, window.location.origin)}
        label={t.install}
        action="copy-install"
        ariaLabel={`${t.copyInstall}: ${t.names[id]}`}
      />
    </div>
  );
}
