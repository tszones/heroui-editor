import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { TemplateId } from '../site/lib/template-groups.ts';

// Vite writes every path with `/`, on Windows too.
export const pathOf = (url: URL) => fileURLToPath(url).replaceAll('\\', '/');
const registry = pathOf(new URL('../site/registry/', import.meta.url));
const react = /^react(-dom)?(\/|$)/;

const shown = new URL('../site/lib/template-sizes.json', import.meta.url);

/** What the templates page and its Markdown say, in whole kilobytes. */
export function writeTemplateSizes(
  baseline: Record<string, { total: number }>
): void {
  const names = ['editor', ...Object.keys(templateEntries)];
  const sizes = Object.fromEntries(
    names.map((name) => [name, Math.round(baseline[name].total)])
  );
  writeFileSync(shown, `${JSON.stringify(sizes, null, 2)}\n`);
}

/** A free template as the install command writes it, ready to be used. */
const template = (file: string, name: string, props = '') => ({
  code: `
import { createRoot } from 'react-dom/client';
import { createElement } from 'react';
import { ${name} } from '${registry}${file}.tsx';
createRoot(document.body).render(createElement(${name}, { onSend() {}, ${props} }));`,
  shared: react,
});

const someEmail =
  "original: { from: 'A', address: '', subject: '', date: 0, text: '' }";
const someComments = "comments: [], author: { author: 'A' }";
const someReleases = 'releases: []';

/** What a page downloads for each template, HeroUI included. */
export const templateEntries = {
  'chat-input': template('chat-input', 'ChatInput'),
  'chat-input-line': template('chat-input-line', 'ChatInputLine'),
  'chat-input-channel': template('chat-input-channel', 'ChatInputChannel'),
  'comment-box': template('comment-box', 'CommentBox'),
  'comment-thread': template('comment-thread', 'CommentThread', someComments),
  'comment-plain': template('comment-plain', 'CommentPlain', someComments),
  'issue-page': template('issue-page', 'IssuePage'),
  'issue-form': template('issue-form', 'IssueForm'),
  'issue-quick': template('issue-quick', 'IssueQuick'),
  'changelog-timeline': template(
    'changelog-timeline',
    'ChangelogTimeline',
    someReleases
  ),
  'changelog-versions': template(
    'changelog-versions',
    'ChangelogVersions',
    someReleases
  ),
  'changelog-list': template('changelog-list', 'ChangelogList', someReleases),
  'changelog-editor': template('changelog-editor', 'ChangelogEditor'),
  'email-reply': template('email-reply', 'EmailReply', someEmail),
  'email-letter': template('email-letter', 'EmailLetter', someEmail),
  'email-split': template('email-split', 'EmailSplit', someEmail),
} satisfies Record<TemplateId | 'changelog-editor', object>;
