import { ContactForm } from '../../components/contact-form';
import { sendMessage } from './actions';

export default function ContactPage() {
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <ContactForm action={sendMessage} />
    </main>
  );
}
