import { Link } from 'wouter';
import { useMessages } from '../../i18n/provider.tsx';
import { CopyCommand } from './copy-command.tsx';

export function ClosingSection() {
  const { closing } = useMessages();
  return (
    <section
      id="quick-start"
      className="landing-section landing-closing"
      aria-labelledby="closing-title"
    >
      <h2 id="closing-title" className="sr-only">
        {closing.title}
      </h2>
      <CopyCommand className="copy-command-large" />
      <nav aria-label={closing.title}>
        <Link href="/docs/installation">{closing.installation}</Link>
        <Link href="/playground">{closing.playground}</Link>
        <a href="/llms.txt">llms.txt</a>
        <a href="/skills/heroui-editor/SKILL.md">{closing.agentSkill}</a>
        <a
          href="https://github.com/tszones/heroui-editor"
          target="_blank"
          rel="noreferrer"
        >
          GitHub
        </a>
      </nav>
    </section>
  );
}
