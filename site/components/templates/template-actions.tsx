import { useMessages } from '../../i18n/provider.tsx';
import { installCommand, templateFiles } from '../../lib/registry-catalog.ts';
import { type TemplateId, templateTitle } from '../../lib/template-groups.ts';
import { templateUsage } from '../../lib/template-usage.ts';
import { StarterLink } from '../library-guide.tsx';
import { useLibrary } from '../../ui/library.ts';
import { CopyButton } from '../copy-button.tsx';
import { SourceButton } from '../styles/style-code.tsx';

export function TemplateActions({ id }: { id: TemplateId }) {
  const { componentStyles: t, templateStyles } = useMessages();
  const library = useLibrary();
  const name = templateTitle(id, templateStyles);
  return (
    <div className="style-actions">
      <SourceButton
        id={id}
        name={name}
        files={templateFiles(id)}
        usage={() => templateUsage(id)}
        setup={templateStyles.setup}
      />
      {library === 'shadcn' ? <StarterLink /> : <CopyButton
        value={() => installCommand(id, window.location.origin)}
        label={t.install}
        ariaLabel={`${t.copyInstall}: ${name}`}
      />}
    </div>
  );
}
