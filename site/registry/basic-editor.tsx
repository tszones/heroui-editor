'use client';

import { Editor, type EditorProps } from 'heroui-editor';
import { FormatToolbar } from './format-toolbar';

export function BasicEditor({
  className = 'h-56',
  placeholder = 'Start writing. Type / to insert a block.',
  ...props
}: EditorProps) {
  return (
    <Editor
      className={className}
      placeholder={placeholder}
      toolbar={<FormatToolbar />}
      floatingToolbar={false}
      {...props}
    />
  );
}
