/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { useMessages } from '../../i18n/provider.tsx';
import { CommandLine } from '../command-line.tsx';
import { CodeTabs } from './code-tabs.tsx';

const managers = [
  { id: 'bun', label: 'bun', command: 'bun add heroui-editor' },
  { id: 'npm', label: 'npm', command: 'npm install heroui-editor' },
  { id: 'pnpm', label: 'pnpm', command: 'pnpm add heroui-editor' },
  { id: 'yarn', label: 'yarn', command: 'yarn add heroui-editor' },
];

export function PmTabs({ packageName }: { packageName: string }) {
  const t = useMessages();
  return (
    <CodeTabs
      label={t.pmTabs.label}
      defaultTab="bun"
      className="docs-install"
      tabs={managers.map((manager) => ({
        ...manager,
        content: (
          <CommandLine
            command={manager.command.replace('heroui-editor', packageName)}
          />
        ),
      }))}
    />
  );
}
