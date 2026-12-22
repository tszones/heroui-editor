import { useMessages } from '../../i18n/provider.tsx';
import { InlineText } from '../inline-text.tsx';

/** Old Blocks Pro addresses still open; this says why there is nothing to buy. */
export function RetiredNotice({ className = '' }: { className?: string }) {
  const { templates } = useMessages();
  return (
    <p data-retired="" className={'text-sm leading-6 text-muted ' + className}>
      <InlineText
        text={templates.retired}
        linkClassName="text-foreground underline underline-offset-4"
      />
    </p>
  );
}
