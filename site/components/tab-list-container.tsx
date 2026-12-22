import { Tabs } from '@heroui/react';
import {
  Children,
  type ComponentProps,
  cloneElement,
  isValidElement,
  type ReactNode,
} from 'react';
import { useMessages } from '../i18n/provider.tsx';

/** HeroUI names the two scroll buttons in English; this names them per locale. */
function rename(children: ReactNode, names: string[]) {
  let next = 0;
  return Children.map(children, (child) =>
    isValidElement<{ 'aria-label'?: string }>(child) && child.type === 'button'
      ? cloneElement(child, { 'aria-label': names[next++] })
      : child
  );
}

export function TabListContainer(props: {
  className?: string;
  children: ReactNode;
}) {
  const { actions } = useMessages();
  const names = [actions.scrollTabsBack, actions.scrollTabsForward];
  return (
    <Tabs.ListContainer
      {...props}
      render={({ children, ...rest }: ComponentProps<'div'>) => (
        <div {...rest}>{rename(children, names)}</div>
      )}
    />
  );
}
