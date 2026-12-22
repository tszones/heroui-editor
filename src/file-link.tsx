import { Download, FileText } from 'lucide-react';
import { fileClasses } from './block-classes.ts';
import { type EditorFile, formatBytes } from './file-source.ts';

/** The same link in the editor and the reader. No hooks: it runs on servers. */
export function FileLink({ file: { src, name, size } }: { file: EditorFile }) {
  return (
    <a
      className={fileClasses.link}
      href={src}
      download={name || true}
      target="_blank"
      rel="noopener noreferrer"
    >
      <FileText className={fileClasses.icon} />
      <span className="min-w-0 flex-1">
        <span className={fileClasses.name}>{name || src}</span>
        {size === undefined ? null : (
          <span className={fileClasses.size}>{formatBytes(size)}</span>
        )}
      </span>
      <Download className={fileClasses.icon} />
    </a>
  );
}
