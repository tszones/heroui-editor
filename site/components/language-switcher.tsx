import { Button, Dropdown } from '@heroui/react';
import { Globe } from 'lucide-react';
import { type ComponentType, lazy, type ReactNode, Suspense, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

import { useI18n } from '../i18n/provider.tsx';
import { getSessionIdentity, onPrivateSnapshotReset } from '../lib/session-module.ts';
import { cn } from '../lib/cn.ts';
import { languageImport } from './language-import.ts';

function RetryMenu({ retry }: { retry: () => void }) {
  const { locale, t } = useI18n();
  const message = locale === 'zh-CN' ? '语言列表加载失败' : 'Could not load languages';
  const action = locale === 'zh-CN' ? '重试' : 'Try again';
  return (
    <Dropdown.Menu
      aria-label={t.language.menuLabel}
      shouldCloseOnSelect={false}
      onAction={retry}
    >
      <Dropdown.Item id="retry" textValue={action}>
        <span className="flex flex-col items-start">
          <span role="alert">{message}</span>
          <span className="underline">{action}</span>
        </span>
      </Dropdown.Item>
    </Dropdown.Menu>
  );
}

const loadMenu = languageImport('language-menu', () => import('./language-menu.tsx'));
// Share only the loaded component. Each trigger owns its retry and choice state.
let loadedMenu: ComponentType<MenuProps> | undefined;
const listeners = new Set<() => void>();
const readMenu = () => loadedMenu;
function subscribeMenu(notify: () => void) {
  if (loadedMenu) return () => {};
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}
type Recovery = { current: () => boolean; load: () => Promise<unknown> };
export type MenuProps = {
  begin: (playground: boolean) => () => boolean;
  retry: () => void;
  onReady: (change: ReactNode) => void;
  onFailure: (recover: Recovery) => void;
};

function currentEditor() {
  const node = document.querySelector('.playground-page [data-lexical-editor]');
  return node && new WeakRef(node);
}

function createMenu() {
  let editor: WeakRef<Element> | null = null;
  async function request() {
    editor = currentEditor();
    try {
      const { LanguageMenu } = await loadMenu();
      if (!loadedMenu) {
        loadedMenu = LanguageMenu;
        for (const notify of listeners) notify();
        listeners.clear();
      }
      return { default: LanguageMenu };
    } catch {
      return { default: RetryMenu };
    }
  }
  let pending: ReturnType<typeof request> | undefined;
  const load = () => (pending ??= request());
  return {
    Menu: loadedMenu ?? lazy<ComponentType<MenuProps>>(load),
    prefetch: () => void load(),
    expired: () => editor !== null && !editor.deref()?.isConnected,
  };
}

// The desktop and drawer triggers can coexist while the viewport changes.
// Only a user action writes this token. It never retains a page or an editor.
let lastChoice: symbol | undefined;

function useLanguageChoice() {
  const [menu, setMenu] = useState(createMenu);
  const [change, setChange] = useState<ReactNode>(null);
  const [failed, setFailed] = useState<Recovery>();
  const [retrying, setRetrying] = useState<Recovery>();
  const latest = useRef<symbol | undefined>(undefined);

  // The trigger survives automatic popover dismissal. A history traversal,
  // even back to the same URL and null state, ends the original choice.
  useLayoutEffect(() => {
    const controller = new AbortController();
    function invalidate() {
      latest.current = undefined;
      setChange(null);
      setFailed(undefined);
      setRetrying(undefined);
      setMenu(createMenu());
    }
    const unsubscribe = onPrivateSnapshotReset(invalidate);
    for (const event of ['popstate', 'pushState', 'replaceState', 'hashchange']) {
      window.addEventListener(event, invalidate, { signal: controller.signal });
    }
    return () => {
      latest.current = undefined;
      unsubscribe();
      controller.abort();
    };
  }, []);

  function begin(playground: boolean) {
    const choice = Symbol();
    latest.current = lastChoice = choice;
    setFailed(undefined);
    setRetrying(undefined);
    const href = location.href;
    const state = history.state;
    const { generation, userId } = getSessionIdentity();
    // A reset replaces the editor node but can reuse its history number.
    const editor = playground && currentEditor();
    return () => {
      const identity = getSessionIdentity();
      return (
        choice === latest.current && choice === lastChoice &&
        location.href === href && history.state === state &&
        generation === identity.generation && userId === identity.userId &&
        (!playground || (editor ? !!editor.deref()?.isConnected : !state?.playgroundEntry))
      );
    };
  }

  async function retryChoice(task: Recovery) {
    if (!task.current()) return;
    setRetrying(task);
    try {
      await task.load();
      if (task.current()) setFailed(undefined);
    } catch {
      // The same choice can be retried again. A later choice owns its own error.
    } finally {
      setRetrying((active) => active === task ? undefined : active);
    }
  }

  // A failed lazy import belongs to the editor that requested it. Reset can
  // replace just that editor. Start fresh only on the next explicit opening.
  function onOpenChange(open: boolean) {
    if (!open) return;
    if (menu.expired()) {
      setMenu(createMenu());
      setFailed(undefined);
      setRetrying(undefined);
    }
  }

  const props: MenuProps = {
    begin,
    retry: () => setMenu(createMenu()),
    onReady: setChange,
    onFailure: setFailed,
  };
  return { menu, props, onOpenChange, change, failed, retrying, retryChoice };
}

export function LanguageSwitcher({ className, onDismiss }: {
  className?: string;
  onDismiss?: () => void;
}) {
  const { t } = useI18n();
  const { menu, props, onOpenChange, change, failed, retrying, retryChoice } = useLanguageChoice();
  // A sibling can finish while this popover is showing a failed import.
  // Replace its contents in place, without changing either trigger's open state.
  const Menu = useSyncExternalStore(subscribeMenu, readMenu, readMenu) ?? menu.Menu;
  const { prefetch } = menu;
  const loading = (
    <Dropdown.Menu aria-label={t.language.menuLabel} aria-busy="true">
      <Dropdown.Item id="loading" isDisabled>
        {t.loading}
      </Dropdown.Item>
    </Dropdown.Menu>
  );
  return (
    <>
      <Dropdown onOpenChange={(open) => {
        onOpenChange(open);
        if (!open) onDismiss?.();
      }}>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={t.language.menuLabel}
          className={cn('header-language-trigger', className)}
          onPointerEnter={prefetch}
          onPointerDown={prefetch}
          onFocus={prefetch}
        >
          <Globe aria-hidden="true" className="size-4" />
        </Button>
        <Dropdown.Popover
          placement="bottom start"
          containerPadding={16}
          className="header-language-popover"
        >
          {/* Keep the trigger and dismissible overlay mounted while the menu loads. */}
          <Suspense fallback={loading}>
            <ChoiceStatus failed={failed} pending={retrying} retry={retryChoice} loading={loading}>
              <Menu {...props} />
            </ChoiceStatus>
          </Suspense>
        </Dropdown.Popover>
      </Dropdown>
      {change}
    </>
  );
}

// Recheck on opening, including after an editor reset while the menu was closed.
function ChoiceStatus({ failed, pending, retry, loading, children }: {
  failed?: Recovery;
  pending?: Recovery;
  retry: (task: Recovery) => void;
  loading: ReactNode;
  children: ReactNode;
}) {
  if (!failed?.current()) return children;
  if (pending === failed) return loading;
  return <RetryMenu retry={() => retry(failed)} />;
}
