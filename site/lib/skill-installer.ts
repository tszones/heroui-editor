/** The installer copies the existing skill bytes into project-local agent directories. */
export function skillInstaller(origin: string) {
  const url = new URL('/skills/heroui-editor/SKILL.md', origin);
  if (
    url.protocol !== 'https:' &&
    url.hostname !== 'localhost' &&
    url.hostname !== '127.0.0.1'
  )
    throw new Error('Skill downloads require HTTPS');
  return `#!/bin/sh
set -eu
skill_tmp=$(mktemp)
trap 'rm -f "$skill_tmp"' EXIT HUP INT TERM
curl --fail --silent --show-error --location '${url.href}' --output "$skill_tmp"
for skill_root in .agents .claude .cursor; do
  mkdir -p "$skill_root/skills/heroui-editor"
  cp "$skill_tmp" "$skill_root/skills/heroui-editor/SKILL.md"
done
printf '%s\\n' 'Installed heroui-editor in .agents, .claude and .cursor skills.'
`;
}
