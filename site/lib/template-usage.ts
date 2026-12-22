import type { TemplateId } from './template-groups.ts';

const send = 'onSend={(message) => save(message)}';
const reply = `<Name
  original={mail}
  signature="Mina Park"
  onSend={({ to, subject, html, text }) => send({ to, subject, html, text })}
/>`;
const create = `<Name
  upload={storeImage}
  onCreate={({ title, document }) => save({ title, document })}
/>`;

const changelog = `<Name releases={releases} />

// The page you write on, for example /changelog/new
import { ChangelogEditor } from '@/components/editor/changelog-editor';

<ChangelogEditor onPublish={(release) => save(release)} />

// The feed, for example app/changelog.xml/route.ts
import { releaseFeed } from '@/components/editor/changelog-release';

export const GET = async () =>
  new Response(releaseFeed({ title, description, url, feedUrl, releases }), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });`;

/** The component each file exports, and how it is put on a page. */
const usage: Record<TemplateId, [name: string, code: string]> = {
  'chat-input': [
    'ChatInput',
    `<Name onSend={({ markdown }, signal) => ask(markdown, signal)} />`,
  ],
  'chat-input-line': ['ChatInputLine', `<Name ${send} />`],
  'chat-input-channel': ['ChatInputChannel', `<Name ${send} />`],
  'comment-box': ['CommentBox', `<Name draft={page.id} ${send} />`],
  'comment-thread': [
    'CommentThread',
    `<Name
  author={{ author: 'Mina Park' }}
  comments={comments}
  ${send}
/>`,
  ],
  'comment-plain': ['CommentPlain', `<Name comments={comments} ${send} />`],
  'issue-page': [
    'IssuePage',
    `<Name upload={storeImage} onSave={(issue) => save(issue)} />`,
  ],
  'issue-form': ['IssueForm', create],
  'issue-quick': [
    'IssueQuick',
    `<Name onCreate={({ title, document }) => save({ title, document })} />`,
  ],
  'changelog-timeline': ['ChangelogTimeline', changelog],
  'changelog-versions': ['ChangelogVersions', changelog],
  'changelog-list': ['ChangelogList', changelog],
  'email-reply': ['EmailReply', reply],
  'email-letter': ['EmailLetter', reply],
  'email-split': ['EmailSplit', reply],
};

/** What to write after installing. The path matches the install command. */
export function templateUsage(id: TemplateId): string {
  const [name, code] = usage[id];
  // Pages that are only read work in a server component.
  const client = id.startsWith('changelog-') ? '' : "'use client';\n\n";
  return `${client}import { ${name} } from '@/components/editor/${id}';

${code.replace('<Name', `<${name}`)}`;
}
