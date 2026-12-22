import { createContext, type ReactNode, useContext, useMemo } from 'react';
import type { TriggerMenuController } from './trigger-menu-controller.ts';

/** What the unstyled popover, list and options need from the open menu. */
export interface MenuSurface {
  controller: TriggerMenuController;
  activeOption?: string;
  select: (id: string) => void;
  /** Name of the list of options. */
  label: string;
}

const MenuSurfaceContext = createContext<MenuSurface | null>(null);

export function MenuSurfaceProvider({
  controller,
  activeOption,
  select,
  label,
  children,
}: MenuSurface & { children: ReactNode }) {
  const surface = useMemo(
    () => ({ controller, activeOption, select, label }),
    [controller, activeOption, select, label]
  );
  return (
    <MenuSurfaceContext.Provider value={surface}>
      {children}
    </MenuSurfaceContext.Provider>
  );
}

export function useMenuSurface(name: string): MenuSurface {
  const surface = useContext(MenuSurfaceContext);
  if (!surface) throw new Error(`${name} must run inside an open menu.`);
  return surface;
}
