import {
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import {
  type ImageToolbarView,
  OPEN_IMAGE_FIELD_COMMAND,
  takeImageField,
} from './image-field-request.ts';
import { $selectedImage } from './image-selected.ts';
import {
  closedImageToolbar,
  type ImageToolbarOptions,
  type ImageToolbarSnapshot,
  pictureAndCaption,
  placeImageToolbar,
  sameImageToolbar,
} from './image-toolbar-session.ts';
import { isComposingKey } from './ime.ts';
import { onNextFrame } from './scroll-reach.ts';
import { SelectionToolbarFocus } from './selection-toolbar-focus.ts';
import { consumeKey, focusFirstControl } from './selection-toolbar-keyboard.ts';
import {
  listen,
  registerToolbarCommands,
  watchPanel,
} from './selection-toolbar-listeners.ts';
import { isShortcut } from './shortcuts.tsx';
import { isOutOfView } from './window-area.ts';

/** Decides when the image toolbar is open and where it sits. */
export class ImageToolbarController {
  private snapshot = closedImageToolbar;
  private readonly focus: SelectionToolbarFocus;
  private notify = () => {};
  private pressed = false;
  /** Asked for from a menu that is still open. */
  private waiting: ImageToolbarView | null = null;
  /** Image whose toolbar was closed with Escape. */
  private dismissed: NodeKey | null = null;
  /** Made when it is needed: this class also runs on the server. */
  private size: ResizeObserver | null = null;
  private watched: Element | null = null;

  constructor(
    readonly editor: LexicalEditor,
    private options: ImageToolbarOptions
  ) {
    this.focus = new SelectionToolbarFocus(editor, () => ({
      ...this.snapshot,
      ...this.options,
    }));
  }

  getSnapshot = () => this.snapshot;
  getServerSnapshot = () => closedImageToolbar;

  configure(options: ImageToolbarOptions) {
    const keys = Object.keys(options) as (keyof ImageToolbarOptions)[];
    const changed = keys.some((key) => options[key] !== this.options[key]);
    this.options = options;
    if (changed) this.schedule();
  }

  /** Callback ref for the panel element. */
  attach = (panel: HTMLElement | null) => {
    if (!panel) return;
    this.focus.panel = panel;
    const stop = watchPanel(panel, this.schedule, () => {
      this.focus.menusChanged();
      if (this.waiting && !this.focus.hasOpenMenu()) this.show(this.waiting);
      this.schedule();
    });
    this.schedule();
    return () => {
      stop();
      this.focus.panel = null;
    };
  };

  subscribe = (notify: () => void) => {
    this.notify = notify;
    const { editor } = this;
    const stopListening = listen({
      down: this.onPointerDown,
      up: this.onPointerUp,
      focus: this.schedule,
      view: this.schedule,
      place: this.focus,
    });
    const unregister = registerToolbarCommands(editor, {
      update: this.schedule,
      editable: this.schedule,
      key: this.onEditorKey,
      escape: this.onEscape,
      link: () => false,
    });
    const stopFields = editor.registerCommand(
      OPEN_IMAGE_FIELD_COMMAND,
      () => {
        this.openField();
        return true;
      },
      COMMAND_PRIORITY_LOW
    );
    this.openField();
    this.schedule();
    return () => {
      stopListening();
      unregister();
      stopFields();
      this.size?.disconnect();
      this.watched = null;
      this.frame.cancel();
      this.snapshot = closedImageToolbar;
      this.notify = () => {};
    };
  };

  /** An open menu keeps focus to itself, so a field waits until it is closed. */
  show = (view: ImageToolbarView) => {
    this.waiting = this.focus.hasOpenMenu() ? view : null;
    if (this.waiting) return;
    this.publish({ ...this.snapshot, view });
    this.schedule();
  };

  private openField() {
    const request = takeImageField(this.editor);
    if (!request) return;
    this.dismissed = null;
    this.publish({ ...this.snapshot, ...request });
    this.schedule();
  }

  /** A press on the document may start a resize: wait until it is over. */
  private onPointerDown = ({ target }: PointerEvent) => {
    this.focus.lastKey = '';
    const root = this.editor.getRootElement();
    if (!(target instanceof Node) || !root?.contains(target)) return;
    this.dismissed = null;
    if (!(target instanceof Element && target.closest('[data-image-handle]')))
      return;
    this.pressed = true;
    this.close();
  };

  private onPointerUp = (event: PointerEvent) => {
    this.focus.released(event);
    if (!this.pressed) return;
    this.pressed = false;
    this.schedule();
  };

  /** Alt F10 goes to the controls, Command K or Control K links the picture. */
  private onEditorKey = (event: KeyboardEvent) => {
    if (!this.snapshot.open) return false;
    if (isShortcut('link', event)) this.show('link');
    else if (event.key === 'F10' && event.altKey)
      focusFirstControl(this.focus.panel);
    else return false;
    event.preventDefault();
    return true;
  };

  private onEscape = (event: KeyboardEvent) => {
    if (!this.snapshot.open || isComposingKey(event)) return false;
    consumeKey(event);
    this.dismissed = this.snapshot.key;
    this.close();
    return true;
  };

  private readonly frame = onNextFrame(() => this.refresh());
  schedule = this.frame.schedule;

  private selected(): NodeKey | null {
    const { editor } = this;
    if (!editor.isEditable() || editor.isComposing()) return null;
    return editor
      .getEditorState()
      .read(() => $selectedImage()?.getKey() ?? null);
  }

  private refresh() {
    const { editor, focus, options } = this;
    const root = editor.getRootElement();
    const key = this.selected();
    if (key !== this.dismissed) this.dismissed = null;
    const { panel } = focus;
    const figure = key ? editor.getElementByKey(key) : null;
    const picture = figure?.firstElementChild;
    if (!root || !panel || !key || !picture) return this.close();
    if (this.pressed || this.dismissed || !focus.isInside())
      return this.close();
    if (root.closest('[data-block-dragging]')) return this.close();
    // A dropped image glides to its place first.
    if (figure?.getAnimations().length) {
      this.schedule();
      return this.close();
    }
    this.watch(picture);
    const rect = pictureAndCaption(picture);
    if (isOutOfView(root, rect, options.keepOpen)) return this.close();
    const { snapshot } = this;
    // Menus are anchored to the toolbar, so it stays put while one is open.
    if (snapshot.open && snapshot.key === key && focus.hasOpenMenu()) return;
    this.publish({
      open: true,
      key,
      view: snapshot.key === key ? snapshot.view : 'tools',
      ...placeImageToolbar(options, root, panel, picture),
    });
  }

  /** The image changes size while it loads and after a width is chosen. */
  private watch(picture: Element) {
    if (this.watched === picture) return;
    this.size?.disconnect();
    this.size ??= new ResizeObserver(() => this.schedule());
    this.size.observe(picture);
    this.watched = picture;
  }

  private close() {
    if (this.snapshot.open)
      this.publish({ ...this.snapshot, open: false, view: 'tools' });
  }

  private publish(next: ImageToolbarSnapshot) {
    if (sameImageToolbar(this.snapshot, next)) return;
    this.snapshot = next;
    this.notify();
  }
}
