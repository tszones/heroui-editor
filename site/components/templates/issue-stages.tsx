import type { ComposerMessage } from 'heroui-editor/blocks';
import { DocumentReader, type ReaderInput } from 'heroui-editor/reader';
import { useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import { readLocalImage } from '../../lib/playground-image.ts';
import { IssueForm } from '../../registry/issue-form.tsx';
import { type Issue, IssuePage } from '../../registry/issue-page.tsx';
import { IssueQuick } from '../../registry/issue-quick.tsx';

const scroller =
  'min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]';

const SAVED = 'templates-issue-page';

type Sample = {
  title: string;
  text: string;
  heading: string;
  done: readonly string[];
  open: readonly string[];
};

/** An issue somebody is in the middle of, in the shape the editor saves. */
function sampleIssue({ title, text, heading, done, open }: Sample): Issue {
  const line = (type: string, value: string, more = {}) => ({
    type,
    version: 1,
    children: [{ type: 'text', version: 1, text: value }],
    ...more,
  });
  const list = {
    type: 'list',
    version: 1,
    listType: 'check',
    tag: 'ul',
    start: 1,
    children: [...done, ...open].map((task, index) =>
      line('listitem', task, { value: index + 1, checked: index < done.length })
    ),
  };
  const children = [
    line('paragraph', text),
    line('heading', heading, { tag: 'h3' }),
    list,
  ];
  // The saved form leaves out what has its usual value.
  const document = { root: { type: 'root', version: 1, children } } as never;
  return { title, document };
}

/** Kept in this browser, where your version would call a server. */
function readSaved(): Issue | undefined {
  try {
    return JSON.parse(localStorage.getItem(SAVED) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
}

export function IssueStagePage() {
  const { labels, sample, templates } = useMessages().templateStyles.issues;
  const [issue] = useState(() => readSaved() ?? sampleIssue(sample));
  return (
    <div className={scroller}>
      <div className="mx-auto max-w-[42rem] px-5 py-8 sm:py-10">
        <IssuePage
          issue={issue}
          labels={labels}
          templates={templates}
          upload={readLocalImage}
          onSave={(next) => localStorage.setItem(SAVED, JSON.stringify(next))}
        />
      </div>
    </div>
  );
}

interface Created {
  id: string;
  title: string;
  document: ReaderInput;
}

function useCreated() {
  const [created, setCreated] = useState<Created[]>([]);
  const add = ({ title, document }: ComposerMessage & { title: string }) =>
    setCreated((all) => [{ id: crypto.randomUUID(), title, document }, ...all]);
  return { created, add };
}

export function IssueStageForm() {
  const {
    created: label,
    labels,
    templates,
  } = useMessages().templateStyles.issues;
  const { created, add } = useCreated();
  return (
    <div className={scroller}>
      <div className="mx-auto flex max-w-[44rem] flex-col gap-8 px-5 py-8">
        <IssueForm
          draft="templates-issue"
          labels={{ ...labels, submit: labels.create }}
          templates={templates}
          upload={readLocalImage}
          onCreate={add}
        />
        {created.length > 0 ? (
          <ul aria-label={label} className="flex flex-col gap-6">
            {created.map(({ id, title, document }) => (
              <li key={id} className="border-t border-separator pt-5">
                <h3 className="pb-2 text-lg font-semibold">{title}</h3>
                <DocumentReader document={document} idPrefix={`${id}-`} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

export function IssueStageQuick() {
  const {
    created: label,
    labels,
    quick,
    templates,
  } = useMessages().templateStyles.issues;
  const { created, add } = useCreated();
  const titles = [...created.map(({ title }) => title), ...quick.list];
  return (
    <div className={`${scroller} bg-background`}>
      <div className="mx-auto flex max-w-[34rem] flex-col gap-6 px-5 py-8 sm:py-12">
        <IssueQuick
          draft="templates-issue-quick"
          labels={{ ...labels, ...quick.labels }}
          templates={templates}
          onCreate={add}
        />
        <ul aria-label={label} className="flex flex-col">
          {titles.map((title, index) => (
            <li
              key={`${titles.length - index}`}
              className="border-b border-separator px-1 py-3 text-[0.9375rem] last:border-b-0"
            >
              {title}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
