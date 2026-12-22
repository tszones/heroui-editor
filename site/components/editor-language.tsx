import { Button, Dropdown, Label } from '@heroui/react';
import { Check, Languages } from 'lucide-react';
import { type ReactNode, useSyncExternalStore } from 'react';
import { I18nProvider } from 'react-aria-components';
import { EditorMessagesProvider } from '../../src/editor-messages.tsx';
import { useI18n } from '../i18n/provider.tsx';
import {
  type EditorLanguageId,
  editorLanguageIds,
  editorLanguageNames,
} from '../lib/editor-language-names.ts';
import {
  demoLanguage,
  useEditorLanguageLabels,
} from '../lib/editor-languages.ts';

function useDemoLanguage(): EditorLanguageId {
  const { locale } = useI18n();
  const chosen = useSyncExternalStore(
    demoLanguage.subscribe,
    demoLanguage.get,
    demoLanguage.onServer
  );
  return chosen ?? locale;
}

/** The editors inside speak `language`; the page around them does not change. */
export function EditorLanguagePreview({
  language,
  children,
}: {
  language: EditorLanguageId;
  children: ReactNode;
}) {
  return (
    <I18nProvider locale={language}>
      <EditorMessagesProvider messages={useEditorLanguageLabels(language)}>
        {children}
      </EditorMessagesProvider>
    </I18nProvider>
  );
}

/** A demo in the language chosen with `EditorLanguageMenu`. */
export function DemoLanguage({ children }: { children: ReactNode }) {
  return (
    <EditorLanguagePreview language={useDemoLanguage()}>
      {children}
    </EditorLanguagePreview>
  );
}

export function EditorLanguageMenu({ showName }: { showName?: boolean }) {
  const { t } = useI18n();
  const language = useDemoLanguage();
  const name = editorLanguageNames[language];
  return (
    <Dropdown>
      <Button
        isIconOnly={!showName}
        size="sm"
        variant="ghost"
        aria-label={`${t.language.editorLabel}: ${name}`}
      >
        <Languages aria-hidden="true" className="size-4" />
        {showName ? name : null}
      </Button>
      <Dropdown.Popover placement="bottom end" className="min-w-44">
        <Dropdown.Menu
          selectionMode="single"
          selectedKeys={[language]}
          disallowEmptySelection
          aria-label={t.language.editorLabel}
          onAction={(key) =>
            void demoLanguage.choose(String(key) as EditorLanguageId)
          }
        >
          {editorLanguageIds.map((id) => (
            <Dropdown.Item key={id} id={id} textValue={editorLanguageNames[id]}>
              <Check
                aria-hidden="true"
                className={`size-3.5 ${id === language ? '' : 'invisible'}`}
              />
              <Label lang={id}>{editorLanguageNames[id]}</Label>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
