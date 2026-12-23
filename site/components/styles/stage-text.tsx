import { editorTheme } from 'heroui-editor';
import type { StageDocument } from '../../lib/component-styles.ts';

const plain = (value: string) => value.replace(/[[\]]/g, '');

/**
 * The words of a sample in the editor's own typography. They are on the page
 * before the editor is, and the editor then takes their place.
 */
export function StageText({
  document: { heading, body, checks },
}: {
  document: StageDocument;
}) {
  return (
    <div className="style-editor overflow-hidden whitespace-pre-wrap">
      <div className="style-document">
        {heading ? (
          <h2 className={editorTheme.heading?.h2}>{plain(heading)}</h2>
        ) : null}
        {body.map((paragraph) => (
          <p key={paragraph} className={editorTheme.paragraph}>
            {plain(paragraph)}
          </p>
        ))}
        {checks ? (
          <ul className={editorTheme.list?.ul}>
            {checks.map((item, index) => (
              <li
                key={item}
                className={
                  index === 0
                    ? editorTheme.list?.listitemChecked
                    : editorTheme.list?.listitemUnchecked
                }
              >
                {plain(item)}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
