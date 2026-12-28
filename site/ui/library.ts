import { useLayoutEffect, useSyncExternalStore } from 'react';
import { useSearch } from 'wouter';
import type { Library } from './library-context.ts';
export { type Library, LibraryContext, useLibrary } from './library-context.ts';
export const libraryFor = (search: string): Library =>
  new URLSearchParams(search).get('ui') === 'shadcn' ? 'shadcn' : 'hero';

// Preserve repeated parameters, fragments and the original encoding of signed values.
export function libraryUrl(href: string, library: Library, explicit = false) {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const hash = href.indexOf('#');
  const base = hash < 0 ? href : href.slice(0, hash);
  const suffix = href.slice(base.length);
  const query = base.indexOf('?');
  const path = query < 0 ? base : base.slice(0, query);
  if (/^\/(?:api|assets|try)(?:\/|$)|\.[a-z0-9]+$/i.test(path)) return href;
  const params = query < 0 ? '' : base.slice(query + 1);
  if (!explicit && (library === 'hero' || new URLSearchParams(params).has('ui'))) return href;
  const entries = params.split('&').filter(item => item && !new URLSearchParams(item).has('ui'));
  if (library === 'shadcn') entries.push('ui=shadcn');
  return path + (entries.length ? '?' + entries.join('&') : '') + suffix;
}

type Controls = Record<string, unknown>;
const loaded: Partial<Record<Library, Controls>> = {};
export const presentation = (library: Library) => loaded[library];
const listeners = new Set<() => void>();
function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}
const notify = () => listeners.forEach(listener => listener());
export async function prepareLibrary(library: Library) {
  if (loaded[library]) return;
  loaded[library] = library === 'shadcn'
    ? (await import('./shadcn/controls.tsx')).controls
    : (await import('./hero.ts')).controls;
  notify();
}

// A reload on the original URL can leave a shadcn entry in forward history.
// Resolve that entry before giving a control the new presentation. Never key
// the route or the editor on the library, including on a failed chunk load.
export function useSiteLibrary(): Library {
  const requested = libraryFor(useSearch());
  const ready = useSyncExternalStore(subscribe, () => !!loaded[requested], () => true);
  const pending = !ready;
  const previous = requested === 'hero' ? 'shadcn' : 'hero';
  useLayoutEffect(() => {
    if (!pending) return;
    const target = location.href;
    void prepareLibrary(requested).catch(() => {
      if (location.href !== target) return;
      const { pathname,search,hash } = location;
      history.replaceState(history.state,'',libraryUrl(pathname+search+hash,previous,true));
      window.dispatchEvent(new Event('library-load-error'));
    });
  },[pending, requested, previous]);
  const active = pending ? previous : requested;
  useLayoutEffect(() => {
    // The presentation module stays cached. A persistent notification must
    // not be replayed if that library is selected again later.
    return () => {
      const queue = presentation(active)?.toast as { clear?: () => void } | undefined;
      queue?.clear?.();
    };
  }, [active]);
  return active;
}

let composing = false;
export function watchComposition() {
  document.addEventListener('compositionstart', () => { composing = true; }, true);
  document.addEventListener('compositionend', () => { composing = false; }, true);
}
export const inComposition = () => composing;
