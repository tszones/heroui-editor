import { useState, useSyncExternalStore } from 'react';

/** A page of your app that text can link to. */
export interface LinkTarget {
  url: string;
  title: string;
  /** Second line, for example the folder. */
  detail?: string;
}

/** Runs for every change of the text; stop work when `signal` aborts. */
export type LinkSearch = (
  query: string,
  signal: AbortSignal
) => readonly LinkTarget[] | Promise<readonly LinkTarget[]>;

interface SearchState {
  query: string;
  results: readonly LinkTarget[];
  isLoading: boolean;
  hasFailed: boolean;
}

const idle: SearchState = {
  query: '',
  results: [],
  isLoading: true,
  hasFailed: false,
};

/** Runs one search at a time, so a slow answer never replaces a newer one. */
class SearchStore {
  private state = idle;
  private notify = () => {};
  private running = new AbortController();

  constructor(public search: LinkSearch) {}

  getSnapshot = () => this.state;
  getServerSnapshot = () => idle;

  subscribe = (notify: () => void) => {
    this.notify = notify;
    void this.run(this.state.query);
    return () => {
      this.running.abort();
      this.notify = () => {};
    };
  };

  run = async (query: string) => {
    this.running.abort();
    const running = new AbortController();
    this.running = running;
    this.publish({ query, isLoading: true });
    try {
      const results = await this.search(query, running.signal);
      if (!running.signal.aborted)
        this.publish({ results, isLoading: false, hasFailed: false });
    } catch {
      if (!running.signal.aborted)
        this.publish({ results: [], isLoading: false, hasFailed: true });
    }
  };

  private publish(change: Partial<SearchState>) {
    this.state = { ...this.state, ...change };
    this.notify();
  }
}

/** Pages found for the typed text. The search starts with an empty query. */
export function useLinkSearch(search: LinkSearch) {
  const [store] = useState(() => new SearchStore(search));
  store.search = search;
  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );
  return { ...state, setQuery: (query: string) => void store.run(query) };
}
