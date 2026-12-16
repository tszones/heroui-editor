import { Button, Label, Modal, TextArea, TextField } from '@heroui/react';
import { useCallback, useRef, useState } from 'react';
import { useLocale } from 'react-aria-components';
import { useEditorMessages } from './editor-messages.tsx';

interface Recognition {
  lang: string;
  continuous: boolean;
  onresult: (event: {
    results: SpeechRecognitionResultList;
    resultIndex: number;
  }) => void;
  onend: () => void;
  onerror: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
function recognitionConstructor() {
  if (typeof window === 'undefined') return undefined;
  const browser: SpeechWindow = window;
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

function useDictation(append: (speech: string) => void) {
  const { locale } = useLocale();
  const Recognition = recognitionConstructor();
  const current = useRef<Recognition | null>(null);
  const [state, setState] = useState<'idle' | 'listening' | 'failed'>('idle');
  // A closed dialog must release the microphone and ignore late results.
  const bind = useCallback((element: HTMLParagraphElement | null) => {
    if (!element) return;
    return () => {
      const active = current.current;
      current.current = null;
      active?.abort();
    };
  }, []);
  const toggle = () => {
    if (!Recognition) return;
    try {
      if (current.current) return current.current.stop();
      const session = new Recognition();
      current.current = session;
      session.lang = locale;
      session.continuous = true;
      session.onresult = ({ results, resultIndex }) => {
        if (current.current !== session) return;
        for (let i = resultIndex; i < results.length; i++) {
          const result = results[i];
          if (result.isFinal && result[0]?.transcript.trim())
            append(result[0].transcript.trim());
        }
      };
      const finish = (next: 'idle' | 'failed') => {
        if (current.current !== session) return;
        current.current = null;
        setState(next);
      };
      session.onend = () => finish('idle');
      session.onerror = () => finish('failed');
      setState('listening');
      session.start();
    } catch {
      const active = current.current;
      current.current = null;
      setState('failed');
      active?.abort();
    }
  };
  return { bind, toggle, state, available: !!Recognition };
}

export function DictationFields({
  insert,
}: {
  insert: (text: string) => void;
}) {
  const { writing } = useEditorMessages();
  const [value, setValue] = useState('');
  const { available, bind, toggle, state } = useDictation((speech) =>
    setValue((text) => (text ? text + ' ' + speech : speech))
  );
  const listening = state === 'listening';
  if (!available) return <Modal.Body>{writing.speechUnavailable}</Modal.Body>;
  return (
    <>
      <Modal.Body className="flex flex-col gap-3">
        <p ref={bind} className="text-sm text-muted">
          {writing.speechPrivacy}
        </p>
        <TextField value={value} onChange={setValue} fullWidth>
          <Label>{writing.transcript}</Label>
          <TextArea rows={4} />
        </TextField>
        {state === 'failed' && (
          <p role="alert" className="text-sm text-danger">
            {writing.speechError}
          </p>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onPress={toggle}>
          {listening ? writing.stopListening : writing.startListening}
        </Button>
        <Button
          isDisabled={listening || !value.trim()}
          onPress={() => insert(value.trim())}
        >
          {writing.insert}
        </Button>
      </Modal.Footer>
    </>
  );
}
