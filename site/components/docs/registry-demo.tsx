import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
} from 'heroui-editor/runtime';
import { ChevronDown } from 'lucide-react';
import { localizedRegistryItems } from '../../i18n/localized-catalog.ts';
import { useI18n } from '../../i18n/provider.tsx';
import { isStyleId } from '../../lib/component-styles.ts';
import { installCommand, registryPath } from '../../lib/registry-catalog.ts';
import { PUBLIC_SITE_ORIGIN } from '../../lib/site-origin.ts';
import { BasicEditor } from '../../registry/basic-editor.tsx';
import editorSource from '../../registry/basic-editor.tsx?registry-source';
import toolbarSource from '../../registry/format-toolbar.tsx?registry-source';
import { CommandLine } from '../command-line.tsx';
import { CodeTabs } from './code-tabs.tsx';
import { ExampleCode } from './example-code.tsx';

const sources = {
  'basic-editor': editorSource,
  'format-toolbar': toolbarSource,
};

function seedNote(title: string, body: string) {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createTextNode(title).toggleFormat('bold')
      ),
      $createParagraphNode().append($createTextNode(body))
    );
}

function RegistryTabs({ locale }: { locale: 'en' | 'zh-CN' }) {
  const t = useI18n().t;
  // Component styles have their own page with a live preview of each.
  const [editor, ...others] = localizedRegistryItems(locale).filter(
    ({ name }) => !isStyleId(name)
  );
  return (
    <>
      <CodeTabs
        label={t.registryDemo.filesLabel}
        defaultTab="install"
        tabs={[
          {
            id: 'install',
            label: t.registryDemo.install,
            content: (
              <CommandLine
                command={installCommand(editor.name, PUBLIC_SITE_ORIGIN)}
              />
            ),
          },
          ...editor.files.map((id: string) => ({
            id,
            label:
              id === 'basic-editor'
                ? t.registryDemo.editor
                : t.registryDemo.toolbar,
            content: (
              <ExampleCode
                source={sources[id as keyof typeof sources]}
                fileName={id + '.tsx'}
              />
            ),
          })),
        ]}
      />
      <details className="group mt-5 px-2 text-sm">
        <summary className="flex w-fit cursor-pointer list-none items-center gap-2 font-medium">
          {t.registryDemo.moreToggle}
          <ChevronDown
            aria-hidden="true"
            className="size-4 text-muted transition-transform group-open:rotate-180"
          />
        </summary>
        {others.map(({ name, title, description }) => (
          <div key={name} className="mt-5 space-y-2">
            <a
              href={registryPath(name)}
              className="font-medium underline underline-offset-4"
            >
              {title}
            </a>
            <p className="leading-6 text-muted">{description}</p>
            <CommandLine command={installCommand(name, PUBLIC_SITE_ORIGIN)} />
          </div>
        ))}
      </details>
    </>
  );
}

export function RegistryDemo() {
  const { locale, t } = useI18n();
  return (
    <div className="not-prose my-6 min-w-0">
      <div className="docs-example docs-document-example">
        <div className="docs-example-stage">
          <div className="docs-example-demo">
            <BasicEditor
              aria-label={t.registryDemo.basicEditorAria}
              seed={() =>
                seedNote(t.registryDemo.seedTitle, t.registryDemo.seedBody)
              }
              className="h-52 sm:h-44"
            />
          </div>
        </div>
        <RegistryTabs locale={locale} />
      </div>
    </div>
  );
}
