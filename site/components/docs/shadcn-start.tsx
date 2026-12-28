import { useI18n } from '../../i18n/provider.tsx';
import { starterGuide } from '../../lib/starter-guide.ts';
import { starterFiles } from '../../ui/shadcn/project.ts';
import { CommandLine } from '../command-line.tsx';
import { CopyButton } from '../copy-button.tsx';
import { ProjectButton } from '../project/project-buttons.tsx';
import { MdxHeading } from './mdx-heading.tsx';

export default function ShadcnStart() {
  const { locale } = useI18n();
  const zh = locale === 'zh-CN';
  const guide = starterGuide(locale);
  return <>
    <MdxHeading level={2} id={guide.add.id}>{guide.add.title}</MdxHeading>
    <p id="shadcn-start">{guide.description}{zh ? '' : ' '}{guide.scope}</p>
    <ProjectButton action="download" load={async()=>starterFiles}/>
    <p>{guide.setup}</p>
    <CommandLine command={guide.install}/><CommandLine command={guide.dev}/>
    <p>{guide.customize}</p>
    {Object.entries(starterFiles).filter(([file])=>file.startsWith('src/') || file === 'package.json').map(([file,text])=><details key={file}><summary>{file}</summary><CopyButton value={text} ariaLabel={(zh?'复制 ':'Copy ')+file}/><pre><code>{text}</code></pre></details>)}
    <MdxHeading level={2} id={guide.fix.id}>{guide.fix.title}</MdxHeading>
    <p>{guide.troubleshoot}</p>
    <CommandLine command={guide.build}/>
  </>;
}
