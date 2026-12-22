import { Tabs } from '@heroui/react';
import { Children, isValidElement, type ReactNode } from 'react';
import { useMessages } from '../../i18n/provider.tsx';

type FrameworkProps = { id: string; label: string; children: ReactNode };

export function Framework({ children }: FrameworkProps) {
  return children;
}

/**
 * One tab per `Framework` block written in the guide. Closed tabs stay in the
 * page, where search engines and coding assistants read them.
 */
export function Frameworks({ children }: { children: ReactNode }) {
  const t = useMessages();
  const frameworks = Children.toArray(children).filter((child) =>
    isValidElement<FrameworkProps>(child)
  );
  return (
    <Tabs variant="secondary" className="my-6 w-full min-w-0">
      <Tabs.ListContainer>
        <Tabs.List aria-label={t.frameworks.label}>
          {frameworks.map(({ props }) => (
            <Tabs.Tab
              key={props.id}
              id={props.id}
              className="whitespace-nowrap"
            >
              {props.label}
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>
      {frameworks.map((framework) => (
        <Tabs.Panel
          key={framework.props.id}
          id={framework.props.id}
          shouldForceMount
          className="px-0 data-[inert=true]:hidden"
        >
          {framework}
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}
