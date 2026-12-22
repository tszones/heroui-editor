/** One screen per group on the templates page; the first look is shown first. */
export const templateGroups = [
  {
    id: 'chat',
    looks: ['chat-input', 'chat-input-line', 'chat-input-channel'],
  },
  {
    id: 'comments',
    looks: ['comment-box', 'comment-thread', 'comment-plain'],
  },
  {
    id: 'issues',
    looks: ['issue-page', 'issue-form', 'issue-quick'],
  },
  {
    id: 'changelog',
    looks: ['changelog-timeline', 'changelog-versions', 'changelog-list'],
  },
  {
    id: 'emails',
    looks: ['email-reply', 'email-letter', 'email-split'],
  },
] as const;

export type TemplateGroupId = (typeof templateGroups)[number]['id'];
export type TemplateId = (typeof templateGroups)[number]['looks'][number];

export const templateIds: readonly TemplateId[] = templateGroups.flatMap(
  ({ looks }) => looks
);

export const isTemplateId = (name: string): name is TemplateId =>
  templateIds.some((id) => id === name);

/** "Chat input: Assistant" */
export function templateTitle(
  id: TemplateId,
  copy: {
    groups: Record<TemplateGroupId, string>;
    names: Record<TemplateId, string>;
    itemTitle: string;
  }
) {
  const group = templateGroups.find(({ looks }) =>
    looks.some((look) => look === id)
  );
  return copy.itemTitle
    .replace('{group}', group ? copy.groups[group.id] : '')
    .replace('{look}', copy.names[id]);
}
