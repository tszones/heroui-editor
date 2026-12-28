import { Button, Modal } from '@heroui/react';
import { Code } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { isStyleId } from '../../lib/component-styles.ts';
import type { ExampleSource } from '../../lib/example-types.ts';
import { inlineParts } from '../../lib/inline-chips.ts';
import { readyParts } from '../../lib/ready-blocks.ts';
import {
  installCommand,
  type RegistryName,
} from '../../lib/registry-catalog.ts';
import { PUBLIC_SITE_ORIGIN } from '../../lib/site-origin.ts';
import { styleUsage } from '../../lib/style-usage.ts';
import { CodeBlock } from '../code-block.tsx';
import { CommandLine } from '../command-line.tsx';
import { LibrarySource } from '../library-guide.tsx';
import { ExampleCode } from '../docs/example-code.tsx';
import { InlineText } from '../inline-text.tsx';
import {
  type LoadProject,
  ProjectButton,
} from '../project/project-buttons.tsx';
import type { StyleFile } from './style-actions.tsx';

const sources = import.meta.glob<ExampleSource>('../../registry/*.tsx', {
  query: '?registry-source',
  import: 'default',
});

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="style-code-step">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/** What the install command writes, in the order people read it. */
type SourceFile = { id: string; source: ExampleSource };

function SourceSteps({
  id,
  files,
  usage,
  setup,
  project,
}: {
  id: RegistryName;
  files: readonly SourceFile[];
  usage?: string;
  setup: string;
  project?: LoadProject;
}) {
  const { componentStyles: t } = useMessages();
  const origin =
    typeof window === 'undefined' ? PUBLIC_SITE_ORIGIN : window.location.origin;
  return (
    <>
      {project ? (
        <div className="flex flex-wrap gap-1 pb-4">
          <ProjectButton action="open" load={project} />
          <ProjectButton action="download" load={project} />
        </div>
      ) : null}
      <Step title={t.install}>
        <CommandLine command={installCommand(id, origin)} />
        <p className="docs-code-note">
          <InlineText text={setup} />
        </p>
      </Step>
      {usage ? (
        <Step title={t.usage}>
          <CodeBlock>{usage}</CodeBlock>
        </Step>
      ) : null}
      <Step title={t.source}>
        {files.map((file) => (
          <ExampleCode
            key={file.id}
            source={file.source}
            fileName={`${file.id}.tsx`}
          />
        ))}
      </Step>
    </>
  );
}

/** Shows what an install command writes before anything is copied. */
export function SourceButton({
  id,
  name,
  files: names,
  usage,
  setup,
  project,
}: {
  id: RegistryName;
  name: string;
  files: readonly string[];
  /** Gets the source of the first file. */
  usage: (source: string) => string | undefined;
  /** What a new project needs before the command. */
  setup: string;
  /** A project with this source in use. */
  project?: LoadProject;
}) {
  const { componentStyles: t } = useMessages();
  const [isOpen, setOpen] = useState(false);
  const [files, setFiles] = useState<readonly SourceFile[]>([]);
  const open = async () => {
    setFiles(
      await Promise.all(
        names.map(async (file) => ({
          id: file,
          source: await sources[`../../registry/${file}.tsx`](),
        }))
      )
    );
    setOpen(true);
  };
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="shrink-0 text-muted"
        aria-label={`${t.viewCode}: ${name}`}
        onPress={open}
      >
        <Code aria-hidden="true" className="size-3.5" />
        {t.code}
      </Button>
      <Modal.Backdrop isOpen={isOpen} onOpenChange={setOpen}>
        <Modal.Container>
          <Modal.Dialog
            aria-label={`${t.viewCode}: ${name}`}
            className="docs-code-dialog"
          >
            <Modal.Header>
              <Modal.Heading>{name}</Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              <LibrarySource />
              {files.length > 0 ? (
                <SourceSteps
                  id={id}
                  files={files}
                  usage={usage(files[0].source.code)}
                  setup={setup}
                  project={project}
                />
              ) : null}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}

/** Shows what a style consists of before anything is copied. */
export function StyleCodeButton({ file, name, usage, look = '' }: StyleFile) {
  const { setup } = useMessages().componentStyles;
  return (
    <SourceButton
      id={file}
      name={name}
      files={[file, ...(readyParts[file] ?? inlineParts[file] ?? [])]}
      usage={(source) =>
        usage ?? (isStyleId(file) ? styleUsage(file, source) : undefined)
      }
      setup={setup}
      project={async (page) => {
        const { styleProject } = await import('../project/style-project.ts');
        return styleProject(file, look, page);
      }}
    />
  );
}
