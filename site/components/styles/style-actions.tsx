import { useMessages } from '../../i18n/provider.tsx';
import {
  installCommand,
  type RegistryName,
} from '../../lib/registry-catalog.ts';
import { useLibrary } from '../../ui/library.ts';
import { StarterLink } from '../library-guide.tsx';
import { CopyButton } from '../copy-button.tsx';
import { StyleCodeButton } from './style-code.tsx';

export interface StyleFile {
  /** Its file in the registry, without the ending. */
  file: RegistryName;
  name: string;
  /** How to use it. Read from the source when it is left out. */
  usage?: string;
  /** Which look of a complete block to start with. */
  look?: string;
}

export function StyleActions(props: StyleFile) {
  const library = useLibrary();
  const { file, name } = props;
  const { componentStyles: t } = useMessages();
  return (
    <div className="style-actions">
      <StyleCodeButton {...props} />
      {library === 'shadcn' ? <StarterLink /> : <CopyButton
        value={() => installCommand(file, window.location.origin)}
        label={t.install}
        action="copy-install"
        ariaLabel={`${t.copyInstall}: ${name}`}
      />}
    </div>
  );
}
