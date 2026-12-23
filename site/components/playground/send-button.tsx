import { Button } from '@heroui/react';
import {
  type ComposerMessage,
  useComposer,
  useEditorMessages,
} from 'heroui-editor/blocks';

// `playground-code.ts` hands out this function word for word.
export function SendButton({
  onSend,
}: {
  onSend: (message: ComposerMessage) => unknown;
}) {
  const { composer: labels } = useEditorMessages();
  const { canSend, error, isSending, send, stop } = useComposer({ onSend });
  return (
    <div className="flex items-center justify-end gap-3 p-2">
      {error ? (
        <p role="alert" className="text-sm text-danger-soft-foreground">
          {labels.sendFailed}
        </p>
      ) : null}
      <Button
        size="sm"
        className="rounded-full"
        isDisabled={!isSending && !canSend}
        onPress={isSending ? stop : send}
      >
        {isSending ? labels.stop : labels.send}
      </Button>
    </div>
  );
}
