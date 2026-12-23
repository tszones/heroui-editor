import type { MigrationNote, MigrationReason } from 'heroui-editor/migrate';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';

/** One row per kind of content that was removed or changed. */
export function MigrationNotes({ notes }: { notes: MigrationNote[] }) {
  const { t } = useI18n();
  const copy = t.migrateTool;
  const reasons: Record<MigrationReason, string> = copy.reasons;
  if (!notes.length) return <p className="migrate-empty">{copy.allKept}</p>;
  return (
    <ul
      className="migrate-notes"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: It scrolls.
      tabIndex={0}
    >
      {notes.map((note) => {
        const value = JSON.stringify(note.value);
        const reason = `${note.feature} ${note.result}` as MigrationReason;
        return (
          <li key={note.result + note.feature + value}>
            <div className="migrate-note-head">
              <strong>
                {formatMessage(copy[note.result], {
                  feature: copy.features[note.feature],
                })}
              </strong>
              {note.at.length > 1 ? (
                <span className="migrate-note-count">
                  {formatMessage(copy.times, { count: note.at.length })}
                </span>
              ) : null}
            </div>
            <p>{reasons[reason]}</p>
            <code title={note.at.slice(0, 20).join(', ')}>{value}</code>
          </li>
        );
      })}
    </ul>
  );
}
