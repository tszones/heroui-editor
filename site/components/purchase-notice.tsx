import { Alert } from '@heroui/react';
import { Link, useSearch } from 'wouter';
import { formatMessage, useI18n } from '../i18n/provider.tsx';
import type { Purchase } from '../lib/account-api.ts';
import { offerOnSale } from '../lib/offer.ts';
import { CommandLine } from './command-line.tsx';
import { LoadingIcon } from './loading-icon.tsx';

type NoticeKind = 'paid' | 'owned' | 'confirming';

/** What the buyer came back with: `?paid=<order>` or `?notice=<reason>`. */
export function noticeFor(
  search: string,
  orders: Purchase[]
): { kind: NoticeKind; order: Purchase } | null {
  const query = new URLSearchParams(search);
  const find = (status: string) =>
    orders.find((item) => item.status === status);
  const paid = query.get('paid');
  if (paid) {
    const order = orders.find(({ orderId }) => orderId === paid);
    if (order?.status === 'available') return { kind: 'paid', order };
    if (order?.status === 'pending') return { kind: 'confirming', order };
    return null;
  }
  const notice = query.get('notice');
  if (notice !== 'owned' && notice !== 'confirming') return null;
  const owned = find('available');
  if (owned)
    return { kind: notice === 'owned' ? 'owned' : 'paid', order: owned };
  const pending = find('pending');
  return pending ? { kind: 'confirming', order: pending } : null;
}

export const proCommands = [
  'npx heroui-editor-pro login',
  'npx heroui-editor-pro add',
];

export function PurchaseNotice({
  orders,
  email,
}: {
  orders: Purchase[];
  email: string;
}) {
  const { t } = useI18n();
  const { manual, notices, productName } = t.account.purchasesPage;
  const notice = noticeFor(useSearch(), orders);
  if (!notice) return null;
  const { kind, order } = notice;
  const copy = notices[kind];
  const values = { product: order.name ?? productName, email };
  return (
    <Alert
      role="status"
      status={kind === 'confirming' ? 'accent' : 'success'}
      className="mb-6 border border-separator shadow-none"
    >
      <Alert.Indicator>
        {kind === 'confirming' ? (
          <LoadingIcon size="sm" decorative />
        ) : undefined}
      </Alert.Indicator>
      <Alert.Content className="min-w-0">
        <Alert.Title>{formatMessage(copy.title, values)}</Alert.Title>
        <Alert.Description className="wrap-anywhere">
          {formatMessage(copy.body, values)}
        </Alert.Description>
        {kind === 'confirming' ? null : (
          <div className="mt-3 w-full space-y-2">
            {proCommands.map((command) => (
              <CommandLine key={command} command={command} />
            ))}
            {offerOnSale ? (
              <Link
                href="/docs/pro-install"
                className="inline-block text-foreground underline underline-offset-4"
              >
                {manual}
              </Link>
            ) : null}
          </div>
        )}
      </Alert.Content>
    </Alert>
  );
}
