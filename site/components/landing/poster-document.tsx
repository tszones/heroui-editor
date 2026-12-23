import {
  Bold,
  Check,
  Code,
  Highlighter,
  Italic,
  Link2,
  List,
  ListChecks,
  Pilcrow,
  Plus,
  Redo2,
  Table2,
  Underline,
  Undo2,
} from 'lucide-react';
import { useMessages } from '../../i18n/provider.tsx';
import '../../pages/landing-poster-document.css';

const tools = [
  [Pilcrow, Plus],
  [Bold, Italic, Underline, Code],
  [Highlighter, Link2],
  [List, ListChecks, Table2],
  [Undo2, Redo2],
];

function Toolbar() {
  return (
    <div className="poster-tools">
      {tools.map((group) => (
        <span key={group[0]?.displayName}>
          {group.map((Icon) => (
            <i
              key={Icon.displayName}
              data-on={Icon === Highlighter || undefined}
            >
              <Icon />
            </i>
          ))}
        </span>
      ))}
    </div>
  );
}

function Table() {
  const { poster } = useMessages();
  return (
    <div className="poster-table">
      {[poster.columns, ...poster.rows].map((row) => (
        <div key={row[0]}>
          {row.map((cell) => (
            <span key={cell}>{cell}</span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** One layer of the poster. Every size is in em, so all layers line up exactly. */
export function PosterDocument() {
  const { poster } = useMessages();
  const [before, link, between, marked, after] = poster.lead;
  return (
    <div className="poster-document">
      <Toolbar />
      <p className="poster-title">{poster.title}</p>
      <p className="poster-lead">
        {before}
        <u>{link}</u>
        {between}
        <mark>{marked}</mark>
        {after}
      </p>
      <Table />
      <div className="poster-row">
        <ul>
          {poster.checks.map((item, index) => (
            <li key={item} data-done={index === 0 || undefined}>
              <i>{index === 0 ? <Check strokeWidth={3} /> : null}</i>
              {item}
            </li>
          ))}
        </ul>
        <blockquote>{poster.quote}</blockquote>
        <pre>
          <b>const</b> state = editor{'\n  '}.<b>getEditorState</b>(){'\n  '}.
          <b>toJSON</b>();
        </pre>
      </div>
    </div>
  );
}
