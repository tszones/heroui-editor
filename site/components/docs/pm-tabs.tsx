/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { useI18n, useMessages } from '../../i18n/provider.tsx';
import { isOwnPackage, pnpmAdd } from '../../lib/pnpm-command.ts';
import { StarterLink } from '../library-guide.tsx';
import { useLibrary } from '../../ui/library.ts';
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
  const zh = useI18n().locale === 'zh-CN';
  const heroOnly = useLibrary() === 'shadcn' && packageName.includes('heroui');
  return (
    <>
      {heroOnly && <p className="library-guide"><StarterLink /> · {zh ? '以下命令适用于 HeroUI' : 'Commands below install HeroUI'}</p>}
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
