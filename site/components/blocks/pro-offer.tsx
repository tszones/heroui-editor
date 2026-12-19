import type { LocalizedBlockEntry } from '../../i18n/localized-catalog.ts';
import { useMessages } from '../../i18n/provider.tsx';
import { PurchaseButton } from '../purchase-button.tsx';

const repo = 'https://github.com/tszones/heroui-editor';

export function ProOfferDetails({ entry }: { entry: LocalizedBlockEntry }) {
  const messages = useMessages();
  const copy = messages.blockPreviews.proOffer;
  const detail =
    entry.id === 'workspace' || entry.id === 'email-editor'
      ? copy.details[entry.id]
      : copy.details.flashcards;
  return (
    <div className="space-y-5 border-t border-separator pt-5 text-sm leading-6">
      <div>
        <h3 className="font-medium">
          {copy.completeExample}{' '}
          <span className="font-normal text-muted">{copy.plannedNote}</span>
        </h3>
        <p className="mt-2 text-xs font-medium text-foreground">
          {detail.sampleTitle}
        </p>
        <dl className="mt-1.5 space-y-1 border-s-2 border-separator ps-3 text-xs">
          {detail.sampleRows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-muted">{label}</dt>
              <dd className="text-end text-foreground tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs leading-5 text-muted">{detail.sampleNote}</p>
      </div>
      <div className="border-t border-separator pt-4">
        <p className="text-muted">{messages.pricing.pro.body}</p>
        <div className="mt-3">
          <PurchaseButton size="sm" />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
          <a
            href={`${repo}/issues`}
            className="text-accent hover:underline hover:underline-offset-4"
          >
            {copy.askOnIssues}
          </a>
          <a
            href={`${repo}/releases`}
            className="text-accent hover:underline hover:underline-offset-4"
          >
            {copy.releaseUpdates}
          </a>
        </div>
      </div>
    </div>
  );
}
