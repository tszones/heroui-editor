'use client';

import { Component, type ReactNode } from 'react';
import { BlockLanguage } from './block-language.ts';

interface BoundaryProps {
  /** New data gives the block another try. */
  data: object;
  /** Set by the reader, for texts in several languages. */
  lang?: string;
  fallback: ReactNode;
  children: ReactNode;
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
    const { lang, fallback, children } = this.props;
    return (
      <BlockLanguage value={lang}>
        {this.state.failed ? fallback : children}
      </BlockLanguage>
    );
  }
}
