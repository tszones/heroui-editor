import { Button } from '@heroui/react';
import type { LucideIcon } from 'lucide-react';
import { cn } from './cn.ts';
import type { LocalizedText } from './localized-text.ts';
import { useLocalizedText } from './use-localized-text.ts';

export interface BlockTextButtonProps {
  label: LocalizedText;
  icon: LucideIcon;
  onPress: () => void;
  /** Shows that it is still working and takes no press. */
  isPending?: boolean;
  /** For a label that says what went wrong. */
  isDanger?: boolean;
}

/** A button with a word in the toolbar of your own block, such as "Add step". */
export function BlockTextButton({
  label,
  icon: Icon,
  onPress,
  isPending,
  isDanger,
}: BlockTextButtonProps) {
  const text = useLocalizedText();
  return (
    <Button
      size="sm"
      variant="ghost"
      isPending={isPending}
      onPress={() => onPress()}
      className={cn(
        '[@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:min-h-11',
        isDanger && 'text-danger-soft-foreground'
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {text(label)}
    </Button>
  );
}
