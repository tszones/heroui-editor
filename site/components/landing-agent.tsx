import { Link } from 'wouter';
import { useMessages } from '../i18n/provider.tsx';

export function AgentSection() {
  const t = useMessages();
  return (
    <section
      className="landing-section border-t border-separator py-14 sm:py-18"
      aria-labelledby="agent-title"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h2
            id="agent-title"
            className="text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            {t.agent.title}
          </h2>
          <p className="mt-3 text-base leading-7 text-muted">{t.agent.body}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-medium">
          <Link href="/docs/ai-tools" className="text-accent hover:underline">
            {t.agent.aiToolsGuide}
          </Link>
          <a href="/llms.txt" className="text-accent hover:underline">
            llms.txt
          </a>
          <a
            href="/skills/heroui-editor/SKILL.md"
            className="text-accent hover:underline"
          >
            {t.agent.agentSkill}
          </a>
        </div>
      </div>
    </section>
  );
}
