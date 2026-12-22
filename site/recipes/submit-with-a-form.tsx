import { sendMessage } from '../../examples/recipes/app/contact/actions.ts';
import { ContactForm } from '../../examples/recipes/components/contact-form.tsx';
import type { ContactState } from '../../examples/recipes/lib/contact.ts';
import { useMessages } from '../i18n/provider.tsx';
import { answer } from './in-page-server.ts';

export default function ContactDemo() {
  const { contact, contactErrors } = useMessages().recipeDemo;
  const texts: Record<string, string> = contactErrors;

  async function send(previous: ContactState, form: FormData) {
    const { errors, sent } = await sendMessage(previous, form);
    if (!errors) return { sent };
    const translated = Object.entries(errors).map(([field, error]) => [
      field,
      texts[error] ?? error,
    ]);
    return { errors: Object.fromEntries(translated) };
  }

  return (
    <ContactForm
      action={(previous, form) => answer(() => send(previous, form))}
      labels={contact}
    />
  );
}
