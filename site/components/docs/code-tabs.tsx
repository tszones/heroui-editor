/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Tabs } from '@heroui/react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';
import { TabListContainer } from '../tab-list-container.tsx';

export function CodeTabs({
  tabs,
  label,
  defaultTab,
  className,
}: {
  tabs: { id: string; label: string; content: ReactNode }[];
  label: string;
  defaultTab: string;
  className?: string;
}) {
  return (
    <Tabs
      defaultSelectedKey={defaultTab}
      variant="secondary"
      className={cn('not-prose docs-code-tabs my-4 min-w-0 w-full', className)}
    >
      <TabListContainer>
        <Tabs.List aria-label={label}>
          {tabs.map((tab) => (
            <Tabs.Tab key={tab.id} id={tab.id}>
              {tab.label}
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </TabListContainer>
      {tabs.map((tab) => (
        <Tabs.Panel key={tab.id} id={tab.id}>
          {tab.content}
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}
