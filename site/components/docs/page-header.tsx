/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button, Dropdown, Label } from '@heroui/react';
import {
  Bot,
  Check,
  ChevronDown,
  Copy,
  CopyX,
  ExternalLink,
  FileText,
  MessageCircle,
} from 'lucide-react';
import { localizePath } from '../../i18n/config.ts';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import {
  openInChatGptUrl,
  openInClaudeUrl,
  pagePath,
} from '../../lib/doc-links.ts';
import type { DocPage } from '../../lib/doc-pages.ts';
import { useCopyFeedback } from '../copy-button.tsx';
import { DocsPager } from './pager.tsx';

export {
  docAssistantPrompt,
  docPublicUrl,
  openInChatGptUrl,
  openInClaudeUrl,
} from '../../lib/doc-links.ts';

const pageActionIds = ['copy', 'view', 'chatgpt', 'claude'] as const;
type PageActionId = (typeof pageActionIds)[number];
const pageIcons: Record<PageActionId, typeof Copy> = {
  copy: Copy,
  view: FileText,
  chatgpt: Bot,
  claude: MessageCircle,
};
const externalActions = new Set<PageActionId>(['chatgpt', 'claude']);

type PageActionsProps = {
  title: string;
  slug: string;
  markdown: string;
  template: boolean;
  templateIndex: boolean;
  examples: boolean;
};

function PageMenuItems({
  title,
  slug,
  markdown,
  template,
  templateIndex,
  examples,
}: PageActionsProps) {
  const { locale, t } = useI18n();
  const actions = [
    {
      id: 'copy',
      title: t.pageHeader.copyPage,
      description: t.pageHeader.copyPageDescription,
    },
    {
      id: 'view',
      title: t.pageHeader.viewMarkdown,
      description: t.pageHeader.viewMarkdownDescription,
    },
    {
      id: 'chatgpt',
      title: t.pageHeader.openInChatGpt,
      description: t.pageHeader.askAboutPage,
    },
    {
      id: 'claude',
      title: t.pageHeader.openInClaude,
      description: t.pageHeader.askAboutPage,
    },
  ] as const;
  const hrefs: Partial<Record<PageActionId, string>> = {
    view: markdown,
    chatgpt: openInChatGptUrl(
      title,
      slug,
      locale,
      template,
      templateIndex,
      examples
    ),
    claude: openInClaudeUrl(
      title,
      slug,
      locale,
      template,
      templateIndex,
      examples
    ),
  };
  return actions.map(({ id, title: itemTitle, description }) => {
    const href = hrefs[id];
    const ItemIcon = pageIcons[id];
    const external = externalActions.has(id);
    return (
      <Dropdown.Item
        key={id}
        id={id}
        textValue={itemTitle}
        href={href}
        target={href ? '_blank' : undefined}
        rel={href ? 'noopener noreferrer' : undefined}
      >
        <ItemIcon aria-hidden="true" className="docs-page-menu-icon" />
        <span className="docs-page-menu-copy">
          <Label>{itemTitle}</Label>
          <span data-slot="description" className="docs-page-menu-description">
            {description}
          </span>
        </span>
        {external ? (
          <ExternalLink
            aria-hidden="true"
            className="docs-page-menu-external"
          />
        ) : null}
      </Dropdown.Item>
    );
  });
}

function PageActionsMenu({
  title,
  slug,
  markdown,
  template,
  templateIndex,
  examples,
}: PageActionsProps) {
  const t = useI18n().t;
  const { feedback, setFeedback, copy } = useCopyFeedback(async () => {
    const response = await fetch(markdown);
    if (
      !response.ok ||
      response.headers.get('content-type')?.includes('text/html')
    ) {
      throw new Error('Markdown unavailable');
    }
    await navigator.clipboard.writeText(await response.text());
  }, 1800);
  const label =
    feedback === 'copied'
      ? t.pageHeader.copied
      : feedback === 'failed'
        ? t.pageHeader.copyFailed
        : t.pageHeader.copyPage;
  const Icon =
    feedback === 'copied' ? Check : feedback === 'failed' ? CopyX : Copy;
  return (
    <Dropdown onOpenChange={(open) => open && setFeedback('idle')}>
      <Button
        size="sm"
        variant="ghost"
        className="docs-pill docs-page-trigger"
        aria-label={
          feedback === 'copied'
            ? t.pageHeader.copiedClipboard
            : formatMessage(t.pageHeader.actionsLabel, { label, title })
        }
      >
        <Icon aria-hidden="true" className="size-3.5" />
        <span aria-live="polite">{label}</span>
        <ChevronDown aria-hidden="true" className="size-3.5 text-muted" />
      </Button>
      <Dropdown.Popover
        placement="bottom end"
        offset={8}
        className="docs-page-menu"
      >
        <Dropdown.Menu
          aria-label={t.pageHeader.menuLabel}
          onAction={(key) => {
            if (key === 'copy') void copy();
          }}
        >
          <PageMenuItems
            title={title}
            slug={slug}
            markdown={markdown}
            template={template}
            templateIndex={templateIndex}
            examples={examples}
          />
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

export function DocsPageHeader({
  page,
  template = false,
  templateIndex = false,
  examples = false,
}: {
  page: { slug: string; title: string; description: string };
  template?: boolean;
  templateIndex?: boolean;
  examples?: boolean;
}) {
  const { locale } = useI18n();
  const markdown = localizePath(
    locale,
    `${pagePath(page.slug, template, templateIndex, examples)}.md`
  );
  return (
    <section className="mb-6 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="font-heading text-3xl leading-tight font-semibold tracking-tight text-foreground">
          {page.title}
        </h1>
        <div className="docs-page-actions">
          <PageActionsMenu
            title={page.title}
            slug={page.slug}
            markdown={markdown}
            template={template}
            templateIndex={templateIndex}
            examples={examples}
          />
          <DocsPager
            slug={page.slug}
            compact
            template={template}
            examples={examples}
          />
        </div>
      </div>
      {examples || !page.description ? null : (
        <p className="max-w-[560px] text-base leading-6 text-muted">
          {page.description}
        </p>
      )}
    </section>
  );
}
