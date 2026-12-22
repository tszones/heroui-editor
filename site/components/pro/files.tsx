import { buttonVariants } from '@heroui/react';
import { Download, FileText } from 'lucide-react';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import { useProMessages } from './messages.ts';

const pages = [1, 2, 3];

/** Pages of the files the editor wrote, spread out as they scroll into view. */
export function Files() {
  const { files } = useProMessages();
  const language = useI18n().locale === 'en' ? 'en' : 'zh';
  const base = `/pro/launch-plan-${language}`;
  const formats = [
    { id: 'pdf', name: files.pdf, open: files.openPdf, Icon: FileText },
    { id: 'docx', name: files.word, open: files.openWord, Icon: Download },
  ];
  return (
    <section className="pro-wrap pro-section" aria-labelledby="pro-files">
      <h2 id="pro-files" className="pro-title">
        {files.title}
      </h2>
      <p className="pro-body">{files.body}</p>
      <div className="pro-files">
        {formats.map(({ id, name, open, Icon }) => (
          <div key={id} className="pro-file">
            <div className="pro-sheets">
              {pages.map((page) => (
                <img
                  key={page}
                  src={`${base}-${id}-${page}.webp`}
                  alt={formatMessage(files.picture, { page, format: name })}
                  width={794}
                  height={1123}
                  loading="lazy"
                  decoding="async"
                  data-page={page}
                />
              ))}
            </div>
            <a
              href={`${base}.${id}`}
              target={id === 'pdf' ? '_blank' : undefined}
              rel="noreferrer"
              download={id === 'docx' || undefined}
              className={buttonVariants({ variant: 'secondary' })}
            >
              <Icon aria-hidden="true" className="size-4" />
              {open}
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
