import Link from 'next/link';

const recipes = [
  { href: '/contact', title: 'Submit with a form' },
  { href: '/notes/welcome', title: 'Save to a database' },
  { href: '/drafts/welcome', title: 'Autosave' },
  { href: '/images', title: 'Store images' },
  { href: '/posts/welcome', title: 'Publish a page' },
  { href: '/reviews/welcome', title: 'Store comments' },
  { href: '/emails/welcome', title: 'Send as an email' },
  { href: '/ai', title: 'Connect your own AI' },
];

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">HeroUI Editor recipes</h1>
      <ul className="mt-4 flex flex-col gap-2">
        {recipes.map(({ href, title }) => (
          <li key={href}>
            <Link href={href} className="underline">
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
