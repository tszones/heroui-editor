import type { LocalizedBlockEntry } from '../../i18n/localized-catalog.ts';
import { useMessages } from '../../i18n/provider.tsx';

const repo = 'https://github.com/tszones/heroui-editor';

export function ProOfferDetails({ entry }: { entry: LocalizedBlockEntry }) {
  const copy = useMessages().blockPreviews.proOffer;
  const detail =
    copy.details[entry.id === 'workspace' ? 'workspace' : 'flashcards'];
  return (
    <div className="space-y-5 border-t border-separator pt-5 text-sm leading-6">
      <div>
        <h3 className="font-medium">{copy.availableToday}</h3>
        <p className="mt-1 text-muted">{detail.today}</p>
      </div>
      <div>
        <h3 className="font-medium">{copy.plannedFor}</h3>
        <p className="mt-1 text-muted">{entry.planned}</p>
      </div>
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
        <p className="text-muted">{copy.salesNotice}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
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

export function ProAvailabilityLinks() {
  const copy = useMessages().blockPreviews.proOffer;
  return (
    <p className="text-sm leading-6 text-muted">
      {copy.availabilityPrefix}
      <a
        href={`${repo}/releases`}
        className="font-medium text-accent hover:underline hover:underline-offset-4"
      >
        {copy.releaseUpdates}
      </a>
      {copy.availabilityMid}
      <a
        href={`${repo}/issues`}
        className="font-medium text-accent hover:underline hover:underline-offset-4"
      >
        {copy.askOnIssues}
      </a>
      {copy.availabilitySuffix}
    </p>
  );
}
