import { useMessages } from '../../i18n/provider.tsx';
import type { StyleId } from '../../lib/component-styles.ts';
import { installCommand, registryPath } from '../../lib/registry-catalog.ts';
import { CopyButton } from '../copy-button.tsx';

/** The same file the install command writes, license included. */
async function readSource(id: StyleId): Promise<string> {
  const response = await fetch(registryPath(id));
  if (!response.ok) throw new Error('Source unavailable');
  const item: { files: { content: string }[] } = await response.json();
  return item.files[0].content;
}

export function StyleActions({ id }: { id: StyleId }) {
  const { componentStyles: t } = useMessages();
  const name = t.names[id];
  return (
    <div className="style-actions">
      <CopyButton
        value={() => readSource(id)}
        label={t.code}
        ariaLabel={`${t.copyCode}: ${name}`}
      />
      <CopyButton
        value={() => installCommand(id, window.location.origin)}
        label={t.install}
        ariaLabel={`${t.copyInstall}: ${name}`}
      />
    </div>
  );
}
