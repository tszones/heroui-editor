import { useI18n } from '../../i18n/provider.tsx';
import { StarterLink } from '../library-guide.tsx';
import { CopyButton } from '../copy-button.tsx';
import button from '../../ui/shadcn/button.tsx?raw';

/** The live site control is copyable. The registry remains a HeroUI project. */
export default function LibrarySource() {
  const zh = useI18n().locale === 'zh-CN';
  return <section className="library-source">
    <p>{zh ? '下面是本站工具栏使用的 shadcn/ui 按钮。独立示例包含按钮、基础格式和代码块。完整示例使用 HeroUI 包。' : 'This is the shadcn/ui button used in the site toolbar. The standalone starter covers buttons, basic formatting and code blocks. The complete example uses the HeroUI package.'}</p>
    <StarterLink />
    <details>
      <summary>shadcn/ui · button.tsx</summary>
      <CopyButton value={button} ariaLabel={zh ? '复制按钮源码' : 'Copy button source'} />
      <pre><code>{button}</code></pre>
    </details>
    <h3>{zh ? '完整示例 · HeroUI' : 'Complete example · HeroUI'}</h3>
  </section>;
}
