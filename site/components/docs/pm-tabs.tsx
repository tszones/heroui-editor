/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { useMessages } from '../../i18n/provider.tsx';
import { isOwnPackage, pnpmAdd } from '../../lib/pnpm-command.ts';
import { CommandLine } from '../command-line.tsx';
import { WithoutScript } from '../without-script.tsx';
import { CodeTabs } from './code-tabs.tsx';

const managers = [
  { id: 'bun', command: (packages: string) => `bun add ${packages}` },
  { id: 'npm', command: (packages: string) => `npm install ${packages}` },
  { id: 'pnpm', command: pnpmAdd },
  { id: 'yarn', command: (packages: string) => `yarn add ${packages}` },
];

export function PmTabs({ packageName }: { packageName: string }) {
  const t = useMessages();
  return (
    <>
      <CodeTabs
        label={t.pmTabs.label}
        defaultTab="bun"
        className="docs-install"
        tabs={managers.map(({ id, command }) => ({
          id,
          label: id,
          content: <CommandLine command={command(packageName)} />,
        }))}
      />
      {isOwnPackage(packageName) ? (
        <WithoutScript
          text={t.agentContent.installPnpm}
          code={pnpmAdd(packageName)}
        />
      ) : null}
    </>
  );
}
