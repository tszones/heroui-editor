import { I18nProvider, useLocale } from '@heroui/react';
import type { ReactNode } from 'react';
import {
  type EditorMessagesOverride,
  EditorMessagesProvider,
  useEditorMessages,
} from './editor-messages.tsx';

const script = (locale: string) => {
  const { language, script: letters } = new Intl.Locale(locale).maximize();
  return `${language}-${letters}`;
};

/**
 * The labels name their language. The app's own locale stays when it only adds
 * a region, such as `ar-EG` around Arabic labels.
 */
function useLabelLocale(labels: string | undefined): string {
  const { locale } = useLocale();
  return labels && script(labels) !== script(locale) ? labels : locale;
}

/** Labels for editors and panels, with the dates and direction that belong. */
export function EditorLanguageProvider({
  messages,
  children,
}: {
  messages?: EditorMessagesOverride;
  children: ReactNode;
}) {
  return (
    <I18nProvider locale={useLabelLocale(messages?.locale)}>
      <EditorMessagesProvider messages={messages}>
        {children}
      </EditorMessagesProvider>
    </I18nProvider>
  );
}

/**
 * One editor's own `messages` and `locale`. Without them it takes the app's.
 * The wrappers are always in place: one that comes and goes would create the
 * editor again, and what was written would be gone.
 */
export function EditorLanguageScope({
  locale,
  messages,
  children,
}: {
  locale?: string;
  messages?: EditorMessagesOverride;
  children: ReactNode;
}) {
  const app = useEditorMessages();
  const fromLabels = useLabelLocale(messages?.locale);
  return (
    <I18nProvider locale={locale ?? fromLabels}>
      <EditorMessagesProvider messages={messages ?? app}>
        {children}
      </EditorMessagesProvider>
    </I18nProvider>
  );
}
