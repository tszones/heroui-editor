import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { noticeBox } from './demand-failure.tsx';

/** One line at the bottom of the window, above everything. */
export function NoticeBar({
  isError = false,
  children,
}: {
  isError?: boolean;
  children: ReactNode;
}) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      role={isError ? 'alert' : 'status'}
      data-editor-overlay=""
      className={noticeBox}
    >
      {children}
    </div>,
    document.body
  );
}
