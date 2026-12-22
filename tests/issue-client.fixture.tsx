import { createRoot } from 'react-dom/client';
import { IssueForm } from '../site/registry/issue-form.tsx';
import { type Issue, IssuePage } from '../site/registry/issue-page.tsx';

const fixture = { saved: [] as string[], created: [] as string[] };
Object.assign(window, { fixture });

const line = (type: string, text: string, more = {}) => ({
  type,
  version: 1,
  children: [{ type: 'text', version: 1, text }],
  ...more,
});
const issue: Issue = {
  title: 'Pause a plan',
  document: JSON.parse(
    JSON.stringify({
      root: {
        type: 'root',
        version: 1,
        children: [
          line('paragraph', 'For people who travel.'),
          {
            type: 'list',
            version: 1,
            listType: 'check',
            tag: 'ul',
            start: 1,
            children: [
              line('listitem', 'Keep the months', { value: 1, checked: true }),
              line('listitem', 'Say so on the invoice', { value: 2 }),
            ],
          },
        ],
      },
    })
  ),
};

const store = () => Promise.resolve('https://files.test/shot.png');

const container = document.getElementById('root');
if (container)
  createRoot(container).render(
    <>
      <section aria-label="Page">
        <IssuePage
          issue={issue}
          upload={store}
          onSave={({ title, document }) =>
            fixture.saved.push(`${title}: ${JSON.stringify(document)}`)
          }
        />
      </section>
      <section aria-label="Form">
        <IssueForm
          upload={store}
          onCreate={({ title, markdown }) =>
            fixture.created.push(`${title}\n${markdown}`)
          }
        />
      </section>
    </>
  );
