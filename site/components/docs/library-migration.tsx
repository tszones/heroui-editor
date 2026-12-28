import { Link } from 'wouter';
import { useI18n } from '../../i18n/provider.tsx';

export function LibraryMigration() {
  const zh = useI18n().locale === 'zh-CN';
  return <aside className="library-guide">
    <h3>{zh ? '迁移到 shadcn/ui 起步工程' : 'Moving to the shadcn/ui starter'}</h3>
    <ol>
      <li>{zh ? '先导出原文档并保留原编辑器。用副本核对节点类型、版本和自定义插件。' : 'Export your document and keep the old editor available. Inspect the node types, versions and custom plugins on a copy.'}</li>
      <li>{zh ? '在独立工程中先验证段落、标题和代码块。表格、评论和自定义节点需要对应的 Lexical 节点和插件。' : 'Test paragraphs, headings and code blocks in a separate project first. Tables, comments and custom nodes need their own Lexical registrations and plugins.'}</li>
      <li>{zh ? '核对导入前后的内容，再测试保存、重新打开和撤销。若有丢失，回到原编辑器读取备份。' : 'Compare the imported content, then test saving, reopening and undo. If anything is missing, reopen the backup in the original editor.'}</li>
    </ol>
    <Link href="/docs/installation#add-the-editor">{zh ? '下载起步工程' : 'Download the starter'}</Link>
    <p>{zh ? '下文的迁移工具、命令和完整编辑器 API 适用于 HeroUI。' : 'The migration tools, commands and full editor APIs below target HeroUI.'}</p>
  </aside>;
}
