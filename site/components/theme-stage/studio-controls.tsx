import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { ControlDock } from './control-dock.tsx';
import { ThemeRibbon } from './theme-ribbon.tsx';

const groups = ['theme', 'color', 'font', 'radius'] as const;

/** Ribbon and dock. A phone shows one group of them at a time. */
export function StudioControls() {
  const { themes } = useMessages();
  const [group, setGroup] = useState<string>('theme');
  return (
    <div className="controls" data-show={group}>
      <ToggleButtonGroup
        className="group-picker"
        aria-label={themes.settings}
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[group]}
        onSelectionChange={(keys) => setGroup(String([...keys][0]))}
      >
        {groups.map((id) => (
          <ToggleButton key={id} id={id} variant="ghost">
            {themes.groupNames[id]}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <ThemeRibbon />
      <ControlDock />
    </div>
  );
}
