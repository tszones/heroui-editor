import { Table } from '@heroui/react';
import { useI18n } from '../i18n/provider.tsx';
import type { RegistrationStats } from '../lib/admin-api.ts';

export function AdminStatsTable({ stats }: { stats: RegistrationStats }) {
  const { t } = useI18n();
  const copy = t.account.admin;
  const max = stats.days.reduce((peak, day) => Math.max(peak, day.count), 0);
  return (
    <Table variant="secondary">
      <Table.ScrollContainer>
        <Table.Content aria-label={copy.tableLabel} className="min-w-[280px]">
          <Table.Header>
            <Table.Column isRowHeader>{copy.date}</Table.Column>
            <Table.Column className="text-right">{copy.newUsers}</Table.Column>
          </Table.Header>
          <Table.Body>
            {stats.days.map((day) => {
              const width = max > 0 ? Math.round((day.count / max) * 100) : 0;
              return (
                <Table.Row key={day.date} id={day.date}>
                  <Table.Cell className="tabular-nums">{day.date}</Table.Cell>
                  <Table.Cell>
                    <div className="flex items-center justify-end gap-3">
                      <span className="tabular-nums">{day.count}</span>
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-16 overflow-hidden rounded-full bg-separator sm:w-32"
                      >
                        <span
                          className="block h-full rounded-full bg-accent"
                          style={{ width: `${width}%` }}
                        />
                      </span>
                    </div>
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
