import { Link } from 'wouter';
import { InlineText } from '../components/inline-text.tsx';
import { MarkdownTool } from '../components/markdown-tool/markdown-tool.tsx';
import { WithoutScript } from '../components/without-script.tsx';
import { useMessages } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import './markdown-tool.css';
import '../route-utilities/word-to-markdown.css';

export function WordToMarkdownPage() {
  const copy = useMessages().markdownTool;
  return (
    <div className="site-container markdown-tool-page">
      <Seo title={copy.pageTitle} description={copy.metaDescription} />
      <header>
        <h1>{copy.title}</h1>
        <p>{copy.lead}</p>
      </header>
      <WithoutScript text={copy.metaDescription} />
      <MarkdownTool />
      <section aria-labelledby="carried-over">
        <h2 id="carried-over">{copy.keptTitle}</h2>
        <table>
          <tbody>
            {copy.kept.map(([what, how]) => (
              <tr key={what}>
                <th scope="row">{what}</th>
                <td>
                  <InlineText text={how} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="markdown-tool-made">
        {copy.madeWith} <Link href="/">HeroUI Editor</Link>
      </p>
    </div>
  );
}
