import { editorTheme } from '../../../src/writer-theme.ts';
import { useMessages } from '../../i18n/provider.tsx';

/**
 * The stage document as static markup, in the same DOM and classes Lexical
 * writes after hydration. The browser paints it from the server HTML, so the
 * first screen is the largest paint from the start instead of waiting for the
 * editor to seed the canvas.
 */
export function StaticDocument() {
  const { poster } = useMessages();
  const [before, link, between, marked, after] = poster.lead;
  const rows = [poster.columns, ...poster.rows].map((row) => row.slice(0, 4));
  return (
    <>
      <h2 className={editorTheme.heading?.h2}>
        <span>{poster.title}</span>
      </h2>
      <p className={editorTheme.paragraph}>
        <span>{before}</span>
        <a
          href="https://heroui-editor.tszones.com"
          className={editorTheme.link}
        >
          <span>{link}</span>
        </a>
        <span>{between}</span>
        <mark>
          <span className={editorTheme.text?.highlight}>{marked}</span>
        </mark>
        <span>{after}</span>
      </p>
      <div
        className={editorTheme.tableScrollableWrapper}
        data-scroll-shadow-mode="auto"
      >
        <table className={editorTheme.table}>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} dir="auto">
                {row.map((cell, cellIndex) =>
                  rowIndex === 0 ? (
                    <th
                      key={cellIndex}
                      dir="auto"
                      className={`${editorTheme.tableCell} ${editorTheme.tableCellHeader}`}
                    >
                      <p className={editorTheme.paragraph} dir="auto">
                        <span>{cell}</span>
                      </p>
                    </th>
                  ) : (
                    <td
                      key={cellIndex}
                      dir="auto"
                      className={editorTheme.tableCell}
                    >
                      <p className={editorTheme.paragraph} dir="auto">
                        <span>{cell}</span>
                      </p>
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className={editorTheme.list?.ul}>
        {poster.checks.map((item, index) => {
          const checked = index === 0;
          return (
            <li
              key={item}
              tabIndex={-1}
              className={
                checked
                  ? editorTheme.list?.listitemChecked
                  : editorTheme.list?.listitemUnchecked
              }
              data-editor-checklist-item=""
              data-editor-listitem-checked={checked ? 'true' : 'false'}
            >
              <span
                data-editor-listitem-checkbox=""
                role="checkbox"
                aria-checked={checked}
                tabIndex={-1}
              >
                <span>{item}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <blockquote className={editorTheme.quote}>
        <span>{poster.quote}</span>
      </blockquote>
    </>
  );
}
