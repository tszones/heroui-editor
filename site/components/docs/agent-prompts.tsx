import { agentPrompts } from '../../lib/agent-prompts.ts';
import { CopyButton } from '../copy-button.tsx';

export function AgentPrompts() {
  return (
    <div className="not-prose divide-y divide-separator">
      {agentPrompts.map(({ id, title, text }) => (
        <section key={id} className="py-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-medium">{title}</h3>
            <CopyButton
              label="Copy prompt"
              ariaLabel={'Copy prompt for ' + title}
              value={text}
            />
          </div>
          <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
        </section>
      ))}
    </div>
  );
}
