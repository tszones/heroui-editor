import { Button } from '@heroui/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useEditorMessages } from './editor-messages.tsx';

export function ImageActions({
  edit,
  remove,
  alwaysVisible = false,
}: {
  edit: () => void;
  remove: () => void;
  alwaysVisible?: boolean;
}) {
  const { image } = useEditorMessages();
  const hidden =
    'pointer-fine:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 group-data-selected:opacity-100';
  return (
    <div
      className={`absolute end-1 top-1 flex rounded-lg border border-separator bg-overlay p-0.5 text-overlay-foreground shadow-overlay ${alwaysVisible ? 'opacity-100' : hidden}`}
    >
      <Button
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label={image.edit}
        onPress={edit}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label={image.remove}
        onPress={remove}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}
