import { lazy, Suspense } from 'react';
import { Link } from 'wouter';
import { useI18n } from '../i18n/provider.tsx';
import { useLibrary } from '../ui/library.ts';

const ShadcnSource = lazy(() => import('./docs/library-source.tsx'));
export function LibrarySource() {
  if (useLibrary() !== 'shadcn') return null;
  return <Suspense fallback={<StarterLink />}><ShadcnSource /></Suspense>;
}

export function StarterLink() {
  const {locale} = useI18n();
  return <Link className="starter-link" href="/docs/installation#add-the-editor">{locale === 'zh-CN' ? '起步源码' : 'Starter source'}</Link>;
}

export function LibraryGuide({commercial=false}:{commercial?:boolean}) {
  const {locale} = useI18n();
  const zh = locale === 'zh-CN';
  if (useLibrary() !== 'shadcn') return null;
  return <aside className="library-guide">
    {commercial ? (zh ? '商业产品和演示仅支持 HeroUI。切换官网界面不会更改购买内容或授权。' : 'Commercial products and demos require HeroUI. Switching the site UI does not change purchases or licenses.') : <>
      {zh ? '本站在共用编辑器中展示 shadcn/ui 控件。原有包、API 和注册表代码适用于 HeroUI。' : 'This site previews shadcn/ui controls in the shared editor. The existing package, API and registry code target HeroUI.'}{' '}
      <Link href="/docs/installation#add-the-editor">{zh ? '使用 shadcn/ui 起步源码' : 'Start with shadcn/ui source'}</Link>
    </>}
  </aside>;
}
