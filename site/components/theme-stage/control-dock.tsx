import { Redo2, RotateCcw, Shuffle, Undo2 } from 'lucide-react';
import { useMessages } from '../../i18n/provider.tsx';
import {
  applyRandomCustomTheme,
  resetCustomTheme,
} from '../../lib/theme-editor-store.ts';
import { AccentControl, BaseControl } from './color-controls.tsx';
import { FontControl, RadiusControl } from './shape-controls.tsx';
import { soften } from './soften.ts';
import { IconButton } from './stage-bar.tsx';
import { useThemeHistory } from './use-theme-history.ts';

function DockActions() {
  const { themes } = useMessages();
  const { undo, redo, canUndo, canRedo } = useThemeHistory();
  return (
    <div className="dock-actions">
      <IconButton
        label={themes.undo}
        isDisabled={!canUndo}
        onPress={() => soften(undo)}
      >
        <Undo2 aria-hidden="true" />
      </IconButton>
      <IconButton
        label={themes.redo}
        isDisabled={!canRedo}
        onPress={() => soften(redo)}
      >
        <Redo2 aria-hidden="true" />
      </IconButton>
      <IconButton
        label={themes.randomize}
        onPress={() => soften(applyRandomCustomTheme)}
      >
        <Shuffle aria-hidden="true" />
      </IconButton>
      <IconButton label={themes.reset} onPress={() => soften(resetCustomTheme)}>
        <RotateCcw aria-hidden="true" />
      </IconButton>
    </div>
  );
}

export function ControlDock() {
  const { themes } = useMessages();
  return (
    <section className="dock" aria-label={themes.settings}>
      <div className="dock-group" data-group="color">
        <AccentControl />
        <BaseControl />
      </div>
      <div className="dock-group" data-group="font">
        <FontControl />
      </div>
      <div className="dock-group" data-group="radius">
        <RadiusControl />
      </div>
      <DockActions />
    </section>
  );
}
