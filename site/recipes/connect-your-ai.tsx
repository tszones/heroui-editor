import type { SuggestedEdit } from 'heroui-editor';
import { AiEditor } from '../../examples/recipes/components/ai-editor.tsx';
import { useI18n, useMessages } from '../i18n/provider.tsx';
import { draftEditsEn, draftEn } from '../reader/draft.en.ts';
import { draftEditsZh, draftZh } from '../reader/draft.zh.ts';
import { answer } from './in-page-server.ts';

export default function AiDemo() {
  const { ai } = useMessages().recipeDemo;
  const isChinese = useI18n().locale === 'zh-CN';
  const edits = isChinese ? draftEditsZh : draftEditsEn;

  async function* playBack(_text: string, _wish: string, signal: AbortSignal) {
    for (const edit of edits) {
      const next: SuggestedEdit = await answer(() => edit);
      if (signal.aborted) return;
      yield next;
    }
  }

  return (
    <AiEditor
      initialState={isChinese ? draftZh : draftEn}
      ask={playBack}
      labels={ai}
    />
  );
}
