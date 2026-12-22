import { Button } from '@heroui/react';
import { Pause, Play } from 'lucide-react';
import { useMessages } from '../../i18n/provider.tsx';
import type { StageControls } from './stage.ts';

/** Pause control for scenes that keep playing. Gone once a visitor takes over. */
export function StageToggle({ stage }: { stage: StageControls }) {
  const { stage: copy } = useMessages();
  if (!stage.running) return null;
  const Icon = stage.paused ? Play : Pause;
  return (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      className="stage-toggle text-muted"
      aria-label={stage.paused ? copy.play : copy.pause}
      onPress={stage.toggle}
    >
      <Icon aria-hidden="true" className="size-3.5" />
    </Button>
  );
}
