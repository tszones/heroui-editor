'use client';

import { Component, type ReactNode, Suspense } from 'react';
import { BlockLanguage } from './block-language.ts';
import { useIsServer } from './block-view.tsx';

interface BoundaryProps {
  /** New data gives the block another try. */
  data: object;
  /** Set by the reader, for texts in several languages. */
  lang?: string;
  /** Says that the block failed. */
  notice: ReactNode;
  /** What is left without the view: its text and what was typed inside. */
  rest: ReactNode;
  /** The reader also runs on servers. */
  isReader?: boolean;
  children: ReactNode;
}

/**
 * A server has no error boundaries. A view that throws there ends in the
 * nearest `Suspense`, so this stands for an error on a server and for loading
 * in the browser.
 */
function Without({ notice, rest }: Pick<BoundaryProps, 'notice' | 'rest'>) {
  const isServer = useIsServer();
  return (
    <>
      {isServer ? notice : null}
      {rest}
    </>
  );
}

/** One block that fails must not take the document with it. */
export class BlockBoundary extends Component<
  BoundaryProps,
  { failed: object | null }
> {
  override state = { failed: null };

  static getDerivedStateFromError() {
    return { failed: {} };
  }

  override componentDidUpdate(previous: BoundaryProps) {
    if (this.state.failed && previous.data !== this.props.data)
      this.setState({ failed: null });
  }

  override render() {
    const { lang, notice, rest, isReader, children } = this.props;
    if (this.state.failed)
      return (
        <>
          {notice}
          {rest}
        </>
      );
    return (
      <BlockLanguage value={lang}>
        {isReader ? (
          <Suspense fallback={<Without notice={notice} rest={rest} />}>
            {children}
          </Suspense>
        ) : (
          children
        )}
      </BlockLanguage>
    );
  }
}
