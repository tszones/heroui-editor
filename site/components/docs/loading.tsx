import { Button } from '@heroui/react';
import { Component, type ReactNode } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { cn } from '../../lib/cn.ts';
import { LoadingIcon, LoadingStatus } from '../loading-icon.tsx';

export function DocsLoadingSkeleton({ label }: { label: string }) {
  return (
    <>
      <LoadingStatus label={label} />
      <span className="docs-loading-lines" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
    </>
  );
}

export function DocsLoading() {
  const t = useMessages();
  return (
    <div className="docs-body-loading">
      <div className="docs-loading-feedback">
        <DocsLoadingSkeleton label={t.loading} />
      </div>
    </div>
  );
}

export function RouteLoading({ docs }: { docs: boolean }) {
  const t = useMessages();
  return docs ? (
    <div className="site-container min-h-[calc(100svh-4rem)] py-20">
      <DocsLoading />
    </div>
  ) : (
    <div className="site-container flex min-h-[calc(100svh-4rem)] items-center justify-center py-20">
      <LoadingIcon size="lg" label={t.loading} />
    </div>
  );
}

type BoundaryProps = {
  children: ReactNode;
  className?: string;
  fullPage?: boolean;
  copy: { error: string; reload: string };
};

export class DocsBodyBoundary extends Component<
  BoundaryProps,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    // A fragment can scroll the prerendered page before its route fails.
    // Reveal the recovery action without moving embedded docs or search.
    if (this.props.fullPage) window.scrollTo({ top: 0, behavior: 'instant' });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className={cn('docs-body-loading', this.props.className)}>
        <p role="alert">{this.props.copy.error}</p>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="mt-4 rounded-md underline underline-offset-[3px]"
          onPress={() => window.location.reload()}
        >
          {this.props.copy.reload}
        </Button>
      </div>
    );
  }
}
