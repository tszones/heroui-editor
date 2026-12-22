import { mergeRegister } from '@lexical/utils';
import {
  $getNearestNodeFromDOMNode,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  KEY_DOWN_COMMAND,
  KEY_ESCAPE_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { OPEN_LINK_COMMAND, openLink } from './link-command.ts';
import {
  $linkAt,
  $readLink,
  $sessionFor,
  $sessionForSelection,
  type LinkSession,
} from './link-session.ts';
import { returnToEditor } from './selection-toolbar-session.ts';

const OPEN_DELAY = 250;
const CLOSE_DELAY = 250;

export interface LinkOptions {
  opensOnHover: boolean;
  /** The panel covers the words, so a click goes straight to the fields. */
  editsOnClick: boolean;
  /** Stay open for a gallery. */
  keepOpen: boolean;
}

/** Decides which link the panel is about and when it is open. */
export class LinkController {
  private session: LinkSession | null = null;
  private notify = () => {};
  private timer = 0;
  private panel: HTMLElement | null = null;
  /** Pointer height, to pick a line of a link that wraps. */
  pointerY: number | null = null;

  constructor(
    readonly editor: LexicalEditor,
    public options: LinkOptions
  ) {}

  getSnapshot = () => this.session;
  getServerSnapshot = () => null;

  attach = (panel: HTMLElement | null) => {
    this.panel = panel;
  };

  subscribe = (notify: () => void) => {
    this.notify = notify;
    const { editor } = this;
    const unregister = mergeRegister(
      editor.registerRootListener((root, previous) => {
        previous?.removeEventListener('pointerover', this.onOver);
        previous?.removeEventListener('pointerout', this.onOut);
        previous?.removeEventListener('click', this.onClick);
        root?.addEventListener('pointerover', this.onOver);
        root?.addEventListener('pointerout', this.onOut);
        root?.addEventListener('click', this.onClick);
      }),
      editor.registerUpdateListener(this.onUpdate),
      editor.registerCommand(
        OPEN_LINK_COMMAND,
        this.onOpen,
        COMMAND_PRIORITY_LOW
      ),
      editor.registerCommand(
        KEY_DOWN_COMMAND,
        this.onKey,
        COMMAND_PRIORITY_LOW
      ),
      // Before the selection toolbar, whose Escape is one layer further out.
      editor.registerCommand(
        KEY_ESCAPE_COMMAND,
        this.onEscape,
        COMMAND_PRIORITY_HIGH
      )
    );
    window.addEventListener('pointerdown', this.onOutside, true);
    return () => {
      unregister();
      window.removeEventListener('pointerdown', this.onOutside, true);
      window.clearTimeout(this.timer);
      this.session = null;
      this.notify = () => {};
    };
  };

  /** Back one step: from the fields to the card, from the card to the text. */
  leave = () => {
    const { session } = this;
    if (!session) return;
    if (session.isEditing && session.key && this.options.opensOnHover) {
      this.publish({ ...session, isEditing: false });
      return this.panel?.focus({ preventScroll: true });
    }
    this.close();
    returnToEditor(this.editor);
  };

  close = () => {
    window.clearTimeout(this.timer);
    this.publish(null);
  };

  edit = () => {
    const { session, editor } = this;
    if (session && editor.isEditable())
      this.publish({ ...session, isEditing: true, isPinned: true });
  };

  /** The pointer is over the panel, so it stays. */
  hold = () => window.clearTimeout(this.timer);

  release = () => {
    if (this.session && !this.session.isPinned) this.closeSoon();
  };

  private publish(next: LinkSession | null) {
    if (next === this.session) return;
    this.session = next;
    this.notify();
  }

  private linkFrom(target: EventTarget | null): LinkSession | null {
    if (!(target instanceof Element) || !target.closest('a')) return null;
    return this.editor.read(() => {
      const link = $linkAt($getNearestNodeFromDOMNode(target));
      return link && $sessionFor(link, false);
    });
  }

  private onOver = (event: PointerEvent) => {
    if (!this.options.opensOnHover || event.pointerType !== 'mouse') return;
    if (event.buttons || this.session?.isPinned) return;
    const session = this.linkFrom(event.target);
    if (!session) return;
    window.clearTimeout(this.timer);
    if (session.key === this.session?.key) return;
    const y = event.clientY;
    this.timer = window.setTimeout(() => {
      this.pointerY = y;
      this.publish(session);
    }, OPEN_DELAY);
  };

  private onOut = (event: PointerEvent) => {
    if (this.session?.isPinned || !this.linkFrom(event.target)) return;
    window.clearTimeout(this.timer);
    this.closeSoon();
  };

  private closeSoon() {
    this.timer = window.setTimeout(() => {
      if (!this.panel?.contains(document.activeElement)) this.close();
    }, CLOSE_DELAY);
  }

  private onClick = (event: MouseEvent) => {
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) return;
    const session = this.linkFrom(event.target);
    if (!session) return;
    window.clearTimeout(this.timer);
    this.pointerY = event.clientY;
    const isEditing = this.options.editsOnClick && this.editor.isEditable();
    this.publish({ ...session, isPinned: true, isEditing });
  };

  private onOutside = (event: PointerEvent) => {
    const { target } = event;
    if (!this.session || this.options.keepOpen) return;
    if (!(target instanceof Element)) return;
    // A menu of the panel is portalled next to it.
    if (this.panel?.contains(target) || target.closest('[role="listbox"]'))
      return;
    if (this.linkFrom(target)?.key !== this.session.key) this.close();
  };

  private onOpen = () => {
    const { editor } = this;
    if (!editor.isEditable()) return false;
    const session = editor.read($sessionForSelection);
    if (!session) return false;
    this.pointerY = null;
    this.publish(session);
    return true;
  };

  private onKey = (event: KeyboardEvent) => {
    const { key, ctrlKey, metaKey, altKey, shiftKey } = event;
    if (key.toLowerCase() !== 'k' || !(ctrlKey || metaKey)) return false;
    if (altKey || shiftKey || !openLink(this.editor)) return false;
    event.preventDefault();
    return true;
  };

  private onEscape = (event: KeyboardEvent) => {
    if (!this.session) return false;
    event.preventDefault();
    this.close();
    return true;
  };

  private onUpdate = () => {
    const { session, editor } = this;
    if (!session?.key) return;
    const { key } = session;
    const link = editor.getEditorState().read(() => $readLink(key));
    if (!link) this.close();
    else if (link.url !== session.url || link.text !== session.text)
      this.publish({ ...session, ...link });
  };
}
