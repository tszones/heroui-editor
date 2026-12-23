import { Button, Separator } from '@heroui/react';
import { BlockChoice, localizedText } from 'heroui-editor/extend';
import { type LucideIcon, Trash2 } from 'lucide-react';

const words = {
  look: { en: 'Look', 'zh-CN': '样式' },
  remove: { en: 'Remove', 'zh-CN': '移除' },
};

/** The last row of every panel: how it looks, and taking it out again. */
export function PanelEnd<Look extends string>({
  look,
  looks,
  lang,
  onChange,
  onRemove,
}: {
  look: Look;
  looks: readonly {
    value: Look;
    label: Record<string, string>;
    icon: LucideIcon;
  }[];
  lang: string;
  onChange: (look: Look) => void;
  onRemove: () => void;
}) {
  return (
    <>
      <Separator />
      <div className="flex items-center justify-between gap-6">
        <BlockChoice
          label={words.look}
          value={look}
          options={looks}
          onChange={onChange}
        />
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={localizedText(words.remove, lang)}
          onPress={onRemove}
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </>
  );
}
