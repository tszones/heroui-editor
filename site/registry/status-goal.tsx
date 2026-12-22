'use client';

import { Button, useLocale } from '@heroui/react';
import {
  EditorPanel,
  useDocumentStats,
  useEditorMessages,
} from 'heroui-editor';
import { Check, Minus, Plus } from 'lucide-react';
import { useState } from 'react';

const STEP = 50;

/** A goal in words. The bar along the top fills while you write. */
export function StatusGoal({ goal: first = 100 }: { goal?: number }) {
  const { status: labels } = useEditorMessages();
  const { locale } = useLocale();
  const { words } = useDocumentStats();
  const [goal, setGoal] = useState(first);
  const share = Math.min(1, words / goal);
  return (
    <EditorPanel
      side="top"
      aria-label={labels.goal}
      className="relative flex shrink-0 items-center gap-1 border-b border-separator bg-surface py-1.5 ps-4 pe-2 text-surface-foreground"
    >
      <output className="flex flex-1 items-center gap-2 text-sm tabular-nums">
        <span dir="ltr" className="flex items-center gap-2">
          <span className="text-xl font-semibold">
            {words.toLocaleString(locale)}
          </span>
          <span className="text-muted">/ {goal.toLocaleString(locale)}</span>
        </span>
        {share === 1 ? (
          <span className="grid size-5 place-items-center rounded-full bg-foreground text-background">
            <Check aria-label={labels.reached} className="size-3.5" />
          </span>
        ) : null}
      </output>
      <Button
        isIconOnly
        variant="ghost"
        aria-label={labels.lowerGoal}
        className="size-10 min-w-10 rounded-lg"
        isDisabled={goal <= STEP}
        onPress={() => setGoal(goal - STEP)}
      >
        <Minus aria-hidden="true" className="size-4" />
      </Button>
      <Button
        isIconOnly
        variant="ghost"
        aria-label={labels.raiseGoal}
        className="size-10 min-w-10 rounded-lg"
        onPress={() => setGoal(goal + STEP)}
      >
        <Plus aria-hidden="true" className="size-4" />
      </Button>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-[-2px] h-[3px] origin-left bg-foreground transition-transform duration-300 motion-reduce:transition-none rtl:origin-right"
        style={{ transform: `scaleX(${share})` }}
      />
    </EditorPanel>
  );
}
