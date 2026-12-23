import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import type { LexicalEditor } from 'lexical';
import {
  type ReactNode,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
} from 'react';
import { AnchoredPanel, type AnchoredPanelProps } from './anchored-panel.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { focusPanel, takesFocus, whenShown } from './editor-panel-focus.ts';
import { addHighlights } from './find-highlights.ts';
import { LinkController, type LinkOptions } from './link-controller.ts';
import { removeLink, saveLink } from './link-edit.ts';
import { caretRect, type LinkSession, linkRect } from './link-session.ts';
import { normalizeUrl } from './link-url.ts';
import { OverlayContext } from './overlay-scope.tsx';
import { returnToEditor } from './return-to-editor.ts';
import { visitSection } from './section-click.ts';
import {
  $selectionRange,
  readSelectionRect,
} from './selection-toolbar-measure.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { copyText } from './write-clipboard.ts';

export interface LinkPanelState {
  editor: LexicalEditor;
  /** Saved URL, or an empty string for a new link. */
  url: string;
  /** Words of the link, or the selected ones. */
  text: string;
  isNew: boolean;
  /** Show fields instead of the card. */
  isEditing: boolean;
  /** False in a read-only document. */
  canEdit: boolean;
  edit: () => void;
  /**
   * Saves in one undo step and goes back to the text. Returns false and does
   * nothing for a URL that is empty or not allowed, such as `javascript:`.
   */
  save: (url: string, text?: string) => boolean;
  /** Keeps the words and drops the link. */
  remove: () => void;
  /** Opens the link in a new tab, or scrolls to the section it names. */
  visit: () => void;
  /** Resolves to false when the browser does not allow it. */
  copy: () => Promise<boolean>;
  /** Back one step: from the fields to the card, or to the text. */
  leave: () => void;
}

export interface LinkPanelProps
  extends Pick<
    AnchoredPanelProps,
    'className' | 'placement' | 'align' | 'onKeyDown'
  > {
  /** Open for a link under the pointer. Without it a click opens the panel. */
  opensOnHover?: boolean;
  children: (link: LinkPanelState) => ReactNode;
}

function useController(editor: LexicalEditor, options: LinkOptions) {
  const [held, setHeld] = useState(() => new LinkController(editor, options));
  let controller = held;
  if (held.editor !== editor) {
    controller = new LinkController(editor, options);
    setHeld(controller);
  }
  controller.options = options;
  const session = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getServerSnapshot
  );
  return { controller, session };
}

function stateFor(
  controller: LinkController,
  session: LinkSession,
  canEdit: boolean
): LinkPanelState {
  const { editor } = controller;
  const { key, url, text } = session;
  const done = () => {
    controller.close();
    returnToEditor(editor);
  };
  return {
    editor,
    url,
    text,
    isNew: key === null,
    isEditing: session.isEditing && canEdit,
    canEdit,
    edit: controller.edit,
    save: (value, words = text) => {
      if (!saveLink(editor, session, value, words)) return false;
      done();
      return true;
    },
    remove: () => {
      if (key) removeLink(editor, key);
      done();
    },
    visit: () => {
      const target = normalizeUrl(url);
      if (target.startsWith('#')) {
        controller.close();
        visitSection(editor, target);
      } else if (target) window.open(target, '_blank', 'noopener,noreferrer');
    },
    copy: () => copyText(url),
    leave: controller.leave,
  };
}

/** Fields that open on purpose are ready to type in. */
function TakeFocus() {
  return (
    <span
      ref={(element) => {
        const panel = element?.closest('section');
        // The panel is hidden until it has been measured and placed.
        if (panel) whenShown(panel, () => focusPanel(panel));
      }}
      hidden
    />
  );
}

/** Browsers stop drawing the selection once the URL field has focus. */
function Selected({ editor }: { editor: LexicalEditor }) {
  const paint = useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;
      const range = editor.read(() => $selectionRange(editor));
      return addHighlights('heroui-selection', range ? [range] : [], -3);
    },
    [editor]
  );
  return <span ref={paint} hidden />;
}

/**
 * A panel for links, without a look. It opens for a link under the pointer or
 * a clicked one, and with Ctrl+K or `openLink` for the caret or the selected
 * words. Put it inside `Editor`.
 */
export function LinkPanel({
  opensOnHover = false,
  children,
  ...props
}: LinkPanelProps) {
  const editor = useEditorComposer();
  const canEdit = useLexicalEditable();
  const { link: labels } = useEditorMessages();
  const { keepOpen } = useContext(OverlayContext);
  const { controller, session } = useController(editor, {
    opensOnHover,
    editsOnClick: props.placement === 'over',
    keepOpen,
  });
  if (!session) return null;
  const { key } = session;
  return (
    <AnchoredPanel
      {...props}
      editor={editor}
      anchorId={key ?? 'new'}
      getRect={() =>
        key
          ? linkRect(editor, key, controller.pointerY)
          : (readSelectionRect(editor) ?? caretRect(editor))
      }
      aria-label={labels.panel}
      data-editing={session.isEditing || undefined}
      onEscape={controller.leave}
      onOutOfView={session.isEditing ? undefined : controller.close}
      onPointerEnter={controller.hold}
      onPointerLeave={controller.release}
    >
      <span
        ref={(element) =>
          controller.attach(element?.closest('section') ?? null)
        }
        hidden
      />
      {key ? null : <Selected editor={editor} />}
      {session.isEditing && takesFocus(editor, keepOpen) ? <TakeFocus /> : null}
      {children(stateFor(controller, session, canEdit))}
    </AnchoredPanel>
  );
}
