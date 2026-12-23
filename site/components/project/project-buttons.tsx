import { Button } from '@heroui/react';
import { Download, Zap } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import type { ProjectFiles } from '../../lib/project-files.ts';
import { openInStackBlitz } from '../../lib/stackblitz.ts';
import type { ProjectPage } from './project-source.ts';

export type LoadProject = (
  page: ProjectPage,
  /** The files stay on the computer of the visitor. */
  isPrivate: boolean
) => Promise<ProjectFiles>;

type ActionId = 'open' | 'download';

const actions: Record<
  ActionId,
  { icon: ReactNode; run: (load: () => Promise<ProjectFiles>) => Promise<void> }
> = {
  open: {
    icon: <Zap aria-hidden="true" className="size-3.5" />,
    run: (load) => openInStackBlitz('HeroUI Editor', load),
  },
  download: {
    icon: <Download aria-hidden="true" className="size-3.5" />,
    run: async (load) => {
      const [{ zipFiles }, files] = await Promise.all([
        import('../../lib/zip-files.ts'),
        load(),
      ]);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(zipFiles('my-editor', files));
      link.download = 'my-editor.zip';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    },
  },
};

/** Runs or saves a project with the code next to it. */
export function ProjectButton({
  action,
  load,
}: {
  action: ActionId;
  load: LoadProject;
}) {
  const { locale, t } = useI18n();
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const { icon, run } = actions[action];
  const press = async () => {
    setState('busy');
    try {
      await run(() => load({ locale, t }, action === 'download'));
      setState('idle');
    } catch {
      setState('failed');
    }
  };
  return (
    <Button
      size="sm"
      variant="ghost"
      className="shrink-0 text-muted"
      isPending={state === 'busy'}
      onPress={press}
    >
      {icon}
      <span aria-live="polite">
        {state === 'failed' ? t.project.failed : t.project[action]}
      </span>
    </Button>
  );
}
