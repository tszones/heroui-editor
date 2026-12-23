import type { Locale } from './config.ts';

/** Search and link-preview copy for /pricing, shared with its product data. */
export const pricingMeta: Record<
  Locale,
  { proTitle: string; proDescription: string }
> = {
  en: {
    proTitle: 'Pricing: free MIT core, optional Pro $29 | HeroUI Editor',
    proDescription:
      'heroui-editor is free and MIT-licensed. HeroUI Editor Pro is an optional one-time $29 per developer page editor with databases, comments and Word/PDF export.',
  },
  'zh-CN': {
    proTitle: '定价：核心 MIT 免费，Pro $29 可选 | HeroUI Editor',
    proDescription:
      'heroui-editor 核心开源、MIT 许可、免费使用。HeroUI Editor Pro 是可选的一次性 $29 整页编辑器（每位开发者），带数据库、评论、版本历史和 Word/PDF 导出。',
  },
};
