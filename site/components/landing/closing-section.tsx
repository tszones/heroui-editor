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
        <Link href="/docs/alternatives">{closing.alternatives}</Link>
        <Link href="/docs/compare">{closing.compare}</Link>
        <Link href="/docs/how-we-test">{closing.howWeTest}</Link>
        <Link href="/playground">{closing.playground}</Link>
        <a href="/llms.txt">llms.txt</a>
        <a href="/skills/heroui-editor/SKILL.md">{closing.agentSkill}</a>
      </nav>
    </section>
  );
}
