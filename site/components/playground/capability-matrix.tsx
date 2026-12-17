import { useI18n } from '../../i18n/provider.tsx';

type MatrixStatus = 'configurable' | 'always' | 'source' | 'unavailable';

export function CapabilityMatrix() {
  const { t } = useI18n();
  const statusLabels = t.playground.matrixStatus as Record<
    MatrixStatus,
    string
  >;
  return (
    <section
      className="playground-matrix"
      aria-labelledby="playground-matrix-title"
    >
      <div className="playground-section-head">
        <h2 id="playground-matrix-title">{t.playground.matrixTitle}</h2>
        <p className="playground-export-note">{t.playground.matrixIntro}</p>
      </div>
      <div className="playground-table-wrap">
        <table className="playground-table">
          <caption className="sr-only">{t.playground.matrixTitle}</caption>
          <thead>
            <tr>
              <th scope="col">{t.playground.matrixColumns.capability}</th>
              <th scope="col">{t.playground.matrixColumns.status}</th>
              <th scope="col">{t.playground.matrixColumns.detail}</th>
            </tr>
          </thead>
          <tbody>
            {t.playground.matrix.map((row) => (
              <tr key={row.key}>
                <th scope="row">{row.capability}</th>
                <td>{statusLabels[row.status as MatrixStatus]}</td>
                <td>{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
