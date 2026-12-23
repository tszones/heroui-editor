import {
  LexicalErrorBoundary,
  type LexicalErrorBoundaryProps,
} from '@lexical/react/LexicalErrorBoundary';
import { ReactExtension } from '@lexical/react/ReactExtension';
import {
  type AnyLexicalExtension,
  type AnyLexicalExtensionArgument,
  configExtension,
  defineExtension,
} from 'lexical';
import { useEditorMessages } from './editor-messages.tsx';

function BlockFailure() {
  const { commands } = useEditorMessages();
  return (
    <span
      data-editor-block-failure=""
      className="inline-block rounded-lg bg-danger-soft px-2 py-1 text-sm text-danger-soft-foreground"
    >
      {commands.blockFailed}
    </span>
  );
}

/** React has written the error to the console by then. */
const reported = () => {};

/**
 * Around every block that React draws. Left alone, Lexical hands the error to
 * the editor, which throws it again: the page around the editor would go blank.
 */
const BlockBoundary = ({ children }: LexicalErrorBoundaryProps) => (
  <LexicalErrorBoundary fallback={<BlockFailure />} onError={reported}>
    {children}
  </LexicalErrorBoundary>
);

export const blockFailures: AnyLexicalExtensionArgument = configExtension(
  ReactExtension,
  { ErrorBoundary: BlockBoundary }
);

/** A block that throws says so in its own place. The text around it can still be edited. */
export const withBlockFailures = (
  extension: AnyLexicalExtension
): AnyLexicalExtension =>
  defineExtension({
    name: '@heroui-editor/drawn',
    dependencies: [extension, blockFailures],
  });
