import { Button } from '@heroui/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/provider.tsx';
import { inComposition, type Library, libraryUrl, prepareLibrary, useLibrary } from '../ui/library.ts';
import './library-switch.css';

export function LibrarySwitch() {
  const { locale } = useI18n();
  const zh = locale === 'zh-CN';
  const current = useLibrary();
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  const failure = zh ? '切换失败，已保留当前页面和草稿。' : 'Switch failed. Your page and draft are unchanged.';
  useLayoutEffect(() => {
    const warn = () => setNotice(failure);
    window.addEventListener('library-load-error',warn);
    return () => window.removeEventListener('library-load-error',warn);
  },[failure]);
  async function choose(next: Library) {
    const ticket = ++request.current;
    setBusy(false);
    setNotice('');
    if (next === current) return;
    const { pathname, search, hash, href } = window.location;
    if (inComposition()) {
      setNotice(zh ? '请先完成输入，再切换组件库。' : 'Finish composing text before switching.');
      return;
    }
    try {
      setBusy(true);
      await prepareLibrary(next);
      if (request.current !== ticket || !group.current || location.href !== href || inComposition()) return;
      const focused = group.current.contains(document.activeElement);
      history.pushState(history.state, '', libraryUrl(pathname + search + hash, next, true));
      if (focused) requestAnimationFrame(() => group.current?.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({preventScroll:true}));
    } catch {
      if (request.current === ticket) setNotice(failure);
    } finally {
      if (request.current === ticket) setBusy(false);
    }
  }
  return <div ref={group} className="library-switch" role="group" aria-label={zh ? '组件库' : 'UI library'} aria-busy={busy}>
    {(['hero','shadcn'] as const).map(id => <Button key={id} size="sm" variant="ghost" aria-pressed={id === current} onPress={() => void choose(id)}>
      {id === 'hero' ? 'HeroUI' : 'shadcn/ui'}
    </Button>)}
    {busy && <span role="status">{zh ? '正在加载，选择当前库可取消' : 'Loading. Choose the current library to cancel.'}</span>}
    {notice && <span role="alert">{notice}</span>}
  </div>;
}
